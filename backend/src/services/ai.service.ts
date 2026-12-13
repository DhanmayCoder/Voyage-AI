import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

interface ItineraryRequest {
  destination: string;
  country?: string;
  duration: number;
  budget?: number;
  currency?: string;
  interests: string[];
  travelStyle?: string;
  startDate?: string;
}

interface DayPlan {
  day: number;
  title: string;
  morning: Activity[];
  afternoon: Activity[];
  evening: Activity[];
  meals: Meal[];
  accommodation: string;
  estimatedCost: number;
  tips: string[];
}

interface Activity {
  time: string;
  name: string;
  description: string;
  duration: string;
  cost: number;
  location: string;
  type: string;
}

interface Meal {
  type: string;
  restaurant: string;
  cuisine: string;
  estimatedCost: number;
}

/**
 * Determine which AI provider is available.
 * Priority: Gemini (free tier) → OpenAI → none.
 */
function getProvider(): 'gemini' | 'openai' | null {
  if (env.GEMINI_API_KEY) return 'gemini';
  if (env.OPENAI_API_KEY) return 'openai';
  return null;
}

// ── Quota Guard ──────────────────────────────────────────────────────────────
/**
 * Tracks Gemini free-tier quota usage in memory.
 * - Catches 429 responses and stores the retry-after timestamp.
 * - Counts daily requests and tokens (resets at midnight).
 * - Before every API call we check if we're still in a cooldown window.
 */
class QuotaGuard {
  private quotaExhaustedUntil: number = 0;   // epoch ms when cooldown ends
  private dailyRequests: number = 0;
  private dailyTokensIn: number = 0;
  private dayKey: string = '';               // 'YYYY-MM-DD' of last reset

  // Free-tier limits (conservative — real limits are higher but vary by key age)
  static readonly MAX_DAILY_REQUESTS = 1_400; // Gemini free: 1,500/day
  static readonly MAX_DAILY_TOKENS = 900_000; // Gemini free: 1M tokens/day

  /** Returns true if we are currently in a quota cooldown. */
  isBlocked(): boolean {
    return Date.now() < this.quotaExhaustedUntil;
  }

  /** Seconds remaining in current cooldown (0 if not blocked). */
  cooldownSeconds(): number {
    const remaining = this.quotaExhaustedUntil - Date.now();
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  /** Returns true if we've hit our self-imposed daily limits. */
  isDailyLimitReached(): boolean {
    this.maybeResetDay();
    return (
      this.dailyRequests >= QuotaGuard.MAX_DAILY_REQUESTS ||
      this.dailyTokensIn >= QuotaGuard.MAX_DAILY_TOKENS
    );
  }

  /** Call this after a successful API call. */
  recordSuccess(estimatedInputTokens = 200): void {
    this.maybeResetDay();
    this.dailyRequests++;
    this.dailyTokensIn += estimatedInputTokens;
    // If we were blocked but the call succeeded, clear the block
    if (this.quotaExhaustedUntil > 0 && Date.now() >= this.quotaExhaustedUntil) {
      this.quotaExhaustedUntil = 0;
    }
  }

  /**
   * Call this when Gemini returns a 429 or quota-related error.
   * Parses the retry-after seconds from the error message if available.
   */
  recordQuotaError(errorMessage: string, retryAfterHeader?: string | null): void {
    // Try to parse retry seconds from header or error message
    let retrySeconds = 60; // default 1 minute cooldown

    if (retryAfterHeader) {
      const parsed = parseInt(retryAfterHeader, 10);
      if (!isNaN(parsed)) retrySeconds = parsed;
    } else {
      // Gemini error messages include "retry in X.XXXs"
      const match = errorMessage.match(/(\d+(?:\.\d+)?)\s*s/i);
      if (match) retrySeconds = Math.ceil(parseFloat(match[1]));
    }

    // Add a buffer and cap at 24h
    retrySeconds = Math.min(retrySeconds + 5, 86400);
    this.quotaExhaustedUntil = Date.now() + retrySeconds * 1000;

    console.warn(
      `[QuotaGuard] Quota hit. Cooldown set for ${retrySeconds}s ` +
      `(until ${new Date(this.quotaExhaustedUntil).toISOString()}).`
    );
  }

  /** Human-readable status string for logs. */
  status(): string {
    this.maybeResetDay();
    return (
      `[QuotaGuard] Today: ${this.dailyRequests} req / ~${this.dailyTokensIn} tokens. ` +
      (this.isBlocked() ? `BLOCKED for ${this.cooldownSeconds()}s` : 'OK')
    );
  }

  private maybeResetDay(): void {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.dailyRequests = 0;
      this.dailyTokensIn = 0;
      console.log('[QuotaGuard] Daily counters reset for', today);
    }
  }
}

// Singleton instance shared across all requests
const quotaGuard = new QuotaGuard();

/** Friendly message returned when the quota is hit. */
function quotaFriendlyMessage(cooldownSecs: number): string {
  const mins = Math.ceil(cooldownSecs / 60);
  if (cooldownSecs <= 15) {
    return `⏳ I'm just catching my breath — Gemini hit its rate limit briefly. Please try again in ${cooldownSecs} seconds!`;
  }
  if (cooldownSecs < 120) {
    return `⏳ **Gemini quota cooldown** (~${cooldownSecs}s remaining)\n\nThe free-tier limit was hit momentarily. Please try again in about a minute. In the meantime, check out our **AI Trip Planner** to start building your itinerary! 🗺️`;
  }
  return `⚠️ **Daily Gemini quota reached** (resets in ~${mins} min)\n\nThe free Gemini tier allows ~1,500 requests/day. You've used them all up for today!\n\n💡 **Tip:** Get a new API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — each key has its own quota.`;
}

// ── Gemini SDK Client ──────────────────────────────────────────────────────
/**
 * Lazily initialised @google/genai client.
 * The SDK natively handles both key formats:
 *   - AIzaSy... (legacy query-param keys)
 *   - AQ....    (new 2026 Auth Keys, sent via x-goog-api-key header)
 */
let _genAI: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!_genAI) {
    _genAI = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return _genAI;
}

/**
 * Ordered list of Gemini model fallbacks.
 * If the primary model (gemini-2.0-flash) exhausts its quota,
 * we automatically retry with the next model in the list.
 */
const GEMINI_MODEL_FALLBACKS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];

/** Returns true if the error indicates a quota/rate-limit problem. */
function isQuotaError(err: any): boolean {
  const msg: string = err?.message || String(err);
  return (
    err?.status === 429 ||
    msg.toLowerCase().includes('quota') ||
    msg.toLowerCase().includes('resource_exhausted') ||
    msg.toLowerCase().includes('rate')
  );
}

/**
 * AI-powered itinerary & chat service.
 * Supports Google Gemini (free) and OpenAI, with automatic fallback to mock data.
 */
export class AIService {
  // ── Itinerary Generation ──────────────────────────────

  /**
   * Generate a complete day-by-day travel itinerary.
   */
  static async generateItinerary(request: ItineraryRequest): Promise<{
    title: string;
    days: DayPlan[];
    totalEstimatedCost: number;
    bestTimeToVisit: string;
    packingList: string[];
    travelTips: string[];
    localCustoms: string[];
  }> {
    const provider = getProvider();

    if (!provider) {
      console.warn('⚠️  No AI API key configured — using mock itinerary');
      return this.generateMockItinerary(request);
    }

    try {
      const systemPrompt = `You are an expert travel planner. Generate detailed, practical travel itineraries with accurate local knowledge. Always respond with valid JSON matching the specified format. Use realistic costs in ${request.currency || 'INR'}.`;
      const userPrompt = this.buildPrompt(request);

      const content =
        provider === 'gemini'
          ? await this.callGemini(systemPrompt, userPrompt, { json: true, maxTokens: 4000 })
          : await this.callOpenAI(systemPrompt, userPrompt, { json: true, maxTokens: 4000 });

      if (!content) {
        throw new AppError('AI did not generate a response', 500);
      }

      return JSON.parse(content);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      console.error('AI generation error:', error.message);
      // Fallback to mock on any error
      return this.generateMockItinerary(request);
    }
  }

  // ── Chat ──────────────────────────────────────────────

  /**
   * Generate a chat response for the AI Travel Assistant.
   */
  static async generateChatResponse(message: string, history: any[]): Promise<string> {
    const provider = getProvider();

    if (!provider) {
      return "I'm your AI travel assistant! Unfortunately, no AI API key is configured right now, so I'm operating in demo mode. But I'd love to help you plan a trip to destinations like Bali, Japan, or Paris!";
    }

    const systemPrompt =
      'You are VoyageAI, a friendly, expert travel assistant. Help users plan trips, suggest destinations, give travel tips, and answer questions. Keep responses concise, helpful, and use emojis.';

    if (provider === 'gemini') {
      return await this.callGeminiChat(systemPrompt, message, history);
    } else {
      return await this.callOpenAIChat(systemPrompt, message, history);
    }
  }

  // ── Gemini API ────────────────────────────────────────

  /**
   * Single-turn Gemini call via official SDK (used for itinerary generation).
   * The SDK handles AQ. / AIzaSy key formats automatically.
   */
  private static async callGemini(
    systemPrompt: string,
    userPrompt: string,
    opts: { json?: boolean; maxTokens?: number } = {}
  ): Promise<string> {
    // ── Quota check ────────────────────────────────────
    if (quotaGuard.isBlocked()) {
      throw new AppError(quotaFriendlyMessage(quotaGuard.cooldownSeconds()), 429);
    }
    if (quotaGuard.isDailyLimitReached()) {
      throw new AppError(quotaFriendlyMessage(86400), 429);
    }
    console.log(quotaGuard.status());

    const preferredModel = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    // Build fallback list: preferred model first, then the rest
    const modelsToTry = [
      preferredModel,
      ...GEMINI_MODEL_FALLBACKS.filter((m) => m !== preferredModel),
    ];
    const genAI = getGenAI();
    let lastErr: any;

    for (const modelName of modelsToTry) {
      try {
        console.log(`[Gemini SDK] generateContent — model: ${modelName}`);
        const response = await genAI.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
            maxOutputTokens: opts.maxTokens || 2048,
            ...(opts.json && { responseMimeType: 'application/json' }),
          },
        });

        quotaGuard.recordSuccess(Math.ceil(userPrompt.length / 4));
        return response.text ?? '';
      } catch (err: any) {
        lastErr = err;
        if (isQuotaError(err)) {
          console.warn(`[Gemini SDK] Quota hit on ${modelName}, trying next fallback...`);
          quotaGuard.recordQuotaError(err?.message || '');
          continue; // try next model
        }
        // Non-quota error — don't retry
        console.error('[Gemini SDK] generateContent error:', err?.message);
        throw new AppError(`Gemini error: ${err?.message}`, 502);
      }
    }

    // All models exhausted
    quotaGuard.recordQuotaError(lastErr?.message || '');
    throw new AppError(quotaFriendlyMessage(quotaGuard.cooldownSeconds()), 429);
  }

  /**
   * Multi-turn Gemini chat via official SDK.
   * SDK handles auth automatically + supports chat sessions with history.
   */
  private static async callGeminiChat(
    systemPrompt: string,
    message: string,
    history: any[]
  ): Promise<string> {
    // ── Quota check ────────────────────────────────────
    if (quotaGuard.isBlocked()) {
      return quotaFriendlyMessage(quotaGuard.cooldownSeconds());
    }
    if (quotaGuard.isDailyLimitReached()) {
      return quotaFriendlyMessage(86400);
    }
    console.log(quotaGuard.status());

    // ── Sanitise history for Gemini's strict alternating turn rules ────────
    // Roles: 'assistant' → 'model'; deduplicate consecutive same-role msgs
    const rawHistory = history
      .filter((m) => m && m.content && typeof m.content === 'string')
      .map((m) => ({
        role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
        content: String(m.content),
      }));

    const deduped: { role: string; content: string }[] = [];
    for (const msg of rawHistory) {
      const last = deduped[deduped.length - 1];
      if (last && last.role === msg.role) {
        last.content += '\n' + msg.content;
      } else {
        deduped.push({ ...msg });
      }
    }
    // History must start with 'user'
    while (deduped.length > 0 && deduped[0].role === 'model') deduped.shift();

    const sdkHistory = deduped.map((m) => ({
      role: m.role as 'user' | 'model',
      parts: [{ text: m.content }],
    }));

    const preferredModel = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    // Build fallback list: preferred model first, then the rest
    const modelsToTry = [
      preferredModel,
      ...GEMINI_MODEL_FALLBACKS.filter((m) => m !== preferredModel),
    ];
    const genAI = getGenAI();

    for (const modelName of modelsToTry) {
      console.log(`[Gemini SDK] Chat — history turns: ${sdkHistory.length}, model: ${modelName}`);
      try {
        const chat = genAI.chats.create({
          model: modelName,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
            maxOutputTokens: 1000,
          },
          history: sdkHistory,
        });

        const response = await chat.sendMessage({ message });
        quotaGuard.recordSuccess(Math.ceil(message.length / 4));

        // Handle safety blocks
        const candidate = response.candidates?.[0];
        if (candidate?.finishReason === 'SAFETY') {
          return "I'm unable to respond to that due to content safety guidelines. Please ask me something else about travel! ✈️";
        }

        return response.text ?? "I'm sorry, I couldn't process that. Please try again.";
      } catch (err: any) {
        if (isQuotaError(err)) {
          console.warn(`[Gemini SDK] Quota hit on ${modelName}, trying next fallback...`);
          quotaGuard.recordQuotaError(err?.message || '');
          continue; // try next model
        }
        console.error('[Gemini SDK] Chat error:', err?.message);
        throw new AppError(`Gemini error: ${err?.message}`, 502);
      }
    }

    // All models exhausted
    return quotaFriendlyMessage(quotaGuard.cooldownSeconds());
  }

  // ── OpenAI API ────────────────────────────────────────

  /**
   * Single-turn OpenAI call (used for itinerary generation).
   */
  private static async callOpenAI(
    systemPrompt: string,
    userPrompt: string,
    opts: { json?: boolean; maxTokens?: number } = {}
  ): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: opts.maxTokens || 2048,
        ...(opts.json && { response_format: { type: 'json_object' } }),
      }),
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as any;
      console.error('OpenAI API error:', response.status, errorData);
      throw new Error(`OpenAI API error ${response.status}: ${errorData?.error?.message || 'Unknown error'}`);
    }

    const data = (await response.json()) as any;
    return data.choices?.[0]?.message?.content || '';
  }

  /**
   * Multi-turn OpenAI chat call with history support.
   */
  private static async callOpenAIChat(
    systemPrompt: string,
    message: string,
    history: any[]
  ): Promise<string> {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as any;
      console.error('OpenAI Chat API error:', response.status, errorData);
      throw new Error(`OpenAI API error ${response.status}: ${errorData?.error?.message || 'Unknown error'}`);
    }

    const data = (await response.json()) as any;
    return data.choices?.[0]?.message?.content || "I'm sorry, I couldn't process that. Please try again.";
  }

  // ── Prompt Builder ────────────────────────────────────

  private static buildPrompt(request: ItineraryRequest): string {
    return `Create a detailed ${request.duration}-day travel itinerary for ${request.destination}${request.country ? `, ${request.country}` : ''}.

Travel Details:
- Duration: ${request.duration} days
- Budget: ${request.budget ? `${request.currency || 'INR'} ${request.budget}` : 'Flexible'}
- Interests: ${request.interests.join(', ')}
- Travel Style: ${request.travelStyle || 'General'}
${request.startDate ? `- Starting: ${request.startDate}` : ''}

Generate a JSON response with this exact structure:
{
  "title": "string - catchy trip title",
  "days": [
    {
      "day": 1,
      "title": "string - day theme",
      "morning": [
        {
          "time": "9:00 AM",
          "name": "activity name",
          "description": "brief description",
          "duration": "2 hours",
          "cost": 500,
          "location": "specific location",
          "type": "sightseeing|food|adventure|culture|relaxation|shopping"
        }
      ],
      "afternoon": [...activities],
      "evening": [...activities],
      "meals": [
        {
          "type": "breakfast|lunch|dinner",
          "restaurant": "restaurant name",
          "cuisine": "cuisine type",
          "estimatedCost": 300
        }
      ],
      "accommodation": "hotel/stay recommendation",
      "estimatedCost": 5000,
      "tips": ["local tip"]
    }
  ],
  "totalEstimatedCost": 50000,
  "bestTimeToVisit": "October to March",
  "packingList": ["item1", "item2"],
  "travelTips": ["tip1", "tip2"],
  "localCustoms": ["custom1", "custom2"]
}

Make it practical, specific with real places, and budget-appropriate.`;
  }

  // ── Mock Data (fallback) ──────────────────────────────

  /**
   * Mock itinerary generator for when no AI key is configured.
   */
  private static generateMockItinerary(request: ItineraryRequest) {
    const days: DayPlan[] = [];

    for (let i = 1; i <= request.duration; i++) {
      days.push({
        day: i,
        title: i === 1 ? `Arrival & ${request.destination} Introduction` :
          i === request.duration ? 'Departure Day' :
            `Exploring ${request.destination} — Day ${i}`,
        morning: [
          {
            time: '9:00 AM',
            name: i === 1 ? 'Hotel Check-in & Freshen Up' : `Morning ${request.interests[0] || 'sightseeing'}`,
            description: `Start your day exploring ${request.destination}`,
            duration: '2 hours',
            cost: request.budget ? Math.round(request.budget * 0.05) : 500,
            location: `${request.destination} city center`,
            type: 'sightseeing',
          },
        ],
        afternoon: [
          {
            time: '2:00 PM',
            name: `${request.interests[1] || 'Local experience'}`,
            description: `Afternoon activity in ${request.destination}`,
            duration: '3 hours',
            cost: request.budget ? Math.round(request.budget * 0.08) : 1000,
            location: `${request.destination} area`,
            type: request.interests[0] || 'culture',
          },
        ],
        evening: [
          {
            time: '7:00 PM',
            name: 'Local Dining Experience',
            description: `Enjoy authentic cuisine of ${request.destination}`,
            duration: '2 hours',
            cost: request.budget ? Math.round(request.budget * 0.06) : 800,
            location: `${request.destination} restaurant district`,
            type: 'food',
          },
        ],
        meals: [
          { type: 'breakfast', restaurant: 'Hotel restaurant', cuisine: 'Continental', estimatedCost: 400 },
          { type: 'lunch', restaurant: `Local ${request.destination} eatery`, cuisine: 'Local', estimatedCost: 600 },
          { type: 'dinner', restaurant: `Popular ${request.destination} restaurant`, cuisine: 'Local', estimatedCost: 800 },
        ],
        accommodation: `Recommended hotel in ${request.destination}`,
        estimatedCost: request.budget ? Math.round(request.budget / request.duration) : 5000,
        tips: [`Carry local currency for small shops in ${request.destination}`],
      });
    }

    return {
      title: `${request.duration}-Day ${request.destination} Adventure`,
      days,
      totalEstimatedCost: request.budget || request.duration * 5000,
      bestTimeToVisit: 'October to March',
      packingList: ['Comfortable walking shoes', 'Sunscreen', 'Camera', 'Light jacket', 'Reusable water bottle'],
      travelTips: [
        `Learn a few basic phrases in the local language`,
        `Book accommodations in advance during peak season`,
        `Keep digital copies of your travel documents`,
      ],
      localCustoms: [
        `Respect local dress codes when visiting religious sites`,
        `Tipping customs vary by location — research beforehand`,
      ],
    };
  }
}
