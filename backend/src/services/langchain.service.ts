import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from '@langchain/core/prompts';
import {
  HumanMessage,
  AIMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { env } from '../config/env';
import { WeatherService } from './weather.service';
import { PlacesService } from './places.service';

// ── Session Memory Store ──────────────────────────────────────────────────────
/**
 * Per-session in-memory chat history.
 * Stores the last MAX_HISTORY messages for each sessionId.
 * In production, replace with a Redis or DB-backed store.
 */
const MAX_HISTORY = 20; // 10 user + 10 assistant messages

interface SessionData {
  history: Array<HumanMessage | AIMessage>;
  lastAccess: number;
}

const sessions = new Map<string, SessionData>();

function getSession(sessionId: string): SessionData {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { history: [], lastAccess: Date.now() });
  }
  const session = sessions.get(sessionId)!;
  session.lastAccess = Date.now();
  return session;
}

function addToHistory(sessionId: string, human: string, ai: string): void {
  const session = getSession(sessionId);
  session.history.push(new HumanMessage(human));
  session.history.push(new AIMessage(ai));
  // Keep only the last MAX_HISTORY messages
  if (session.history.length > MAX_HISTORY) {
    session.history = session.history.slice(-MAX_HISTORY);
  }
}

// Prune sessions older than 2 hours every 30 minutes
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [id, data] of sessions.entries()) {
    if (now - data.lastAccess > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}, 30 * 60 * 1000).unref();

// ── Travel Tools ──────────────────────────────────────────────────────────────

const weatherTool = tool(
  async ({ city }: { city: string }) => {
    try {
      const w = await WeatherService.getCurrentWeather(city.trim());
      return (
        `Current weather in ${w.city}, ${w.country}: ` +
        `${w.temperature}°C (feels like ${w.feelsLike}°C), ${w.description}. ` +
        `Humidity: ${w.humidity}%, Wind: ${w.windSpeed} m/s.`
      );
    } catch (err: any) {
      return `Could not fetch weather for "${city}".`;
    }
  },
  {
    name: 'get_current_weather',
    description:
      'Get live weather conditions for a city. Use when the user asks about weather, temperature, climate, or what to pack. Input is the city name.',
    schema: z.object({ city: z.string().describe('The city name, e.g. "Tokyo" or "Bali"') }),
  }
);

const placesTool = tool(
  async ({ query }: { query: string }) => {
    try {
      const places = await PlacesService.textSearch(query, 'tourist_attraction');
      if (!places.length) return `No attractions found for "${query}".`;
      return places
        .slice(0, 5)
        .map((p, i) => `${i + 1}. ${p.name} — ${p.address} (⭐ ${p.rating})`)
        .join('\n');
    } catch {
      return `Could not fetch attractions for "${query}".`;
    }
  },
  {
    name: 'get_top_attractions',
    description:
      'Look up top tourist attractions and things to do at a destination. Use when the user asks what to see, visit, or do. Input should be the destination, e.g. "top attractions in Tokyo".',
    schema: z.object({ query: z.string().describe('Search query, e.g. "things to do in Bali"') }),
  }
);

const travelTipTool = tool(
  async ({ destination }: { destination: string }) => {
    const d = destination.toLowerCase();

    if (d.includes('japan') || d.includes('tokyo') || d.includes('osaka') || d.includes('kyoto')) {
      return 'Japan travel tips: Best time Mar–May or Oct–Nov. Currency: JPY. Use IC card (Suica) for transit. Bow as a greeting, remove shoes indoors, no tipping. Visa-free for most up to 90 days.';
    }
    if (d.includes('bali') || d.includes('indonesia')) {
      return 'Bali travel tips: Best time Apr–Oct (dry season). Currency: IDR. Dress modestly at temples. Carry cash for local markets. Visa on arrival ~$35 for 30 days.';
    }
    if (d.includes('paris') || d.includes('france')) {
      return 'Paris tips: Best time Apr–Jun or Sep–Nov. Currency: EUR. Metro is best for transport. Book Eiffel Tower & Louvre online in advance. Learn basic French phrases.';
    }
    if (d.includes('india') || d.includes('delhi') || d.includes('mumbai') || d.includes('goa') || d.includes('rajasthan')) {
      return 'India tips: Best time Oct–Mar. Currency: INR. Use UPI or cash widely. Dress conservatively at religious sites. Use bottled water. e-Visa available for most nationalities.';
    }
    if (d.includes('dubai') || d.includes('uae')) {
      return 'Dubai tips: Best time Nov–Mar. Currency: AED. Dress modestly in public. Alcohol only at licensed venues. Metro is efficient. Tip 10–15% at restaurants.';
    }
    if (d.includes('thailand') || d.includes('bangkok') || d.includes('phuket')) {
      return 'Thailand tips: Best time Nov–Mar. Currency: THB. Remove shoes at temples. Use Grab app for rides. Street food is safe and great. Visa on arrival available.';
    }
    if (d.includes('europe') || d.includes('italy') || d.includes('spain') || d.includes('germany')) {
      return 'Europe tips: Schengen visa covers 27 countries. Validate train tickets before boarding. Tip ~10% at restaurants. Book popular sites in advance. Cards widely accepted.';
    }

    return `${destination} travel tips: Research visa requirements. Get travel insurance. Carry local currency. Download offline maps. Learn basic local phrases. Keep digital passport copies.`;
  },
  {
    name: 'get_travel_tips',
    description:
      'Get practical travel advice, visa info, currency, best time to visit, and cultural tips for a destination. Use when the user asks for travel advice or planning guidance.',
    schema: z.object({ destination: z.string().describe('The destination country or city') }),
  }
);

// ── LLM Factory ───────────────────────────────────────────────────────────────

function createLLM() {
  if (env.GEMINI_API_KEY) {
    return new ChatGoogleGenerativeAI({
      model: env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
      apiKey: env.GEMINI_API_KEY,
      temperature: 0.7,
      maxOutputTokens: 1500,
    });
  }
  if (env.OPENAI_API_KEY) {
    return new ChatOpenAI({
      model: env.OPENAI_MODEL || 'gpt-4o-mini',
      apiKey: env.OPENAI_API_KEY,
      temperature: 0.7,
      maxTokens: 1500,
    });
  }
  throw new Error(
    'No AI API key configured. Set GEMINI_API_KEY or OPENAI_API_KEY in your .env file.'
  );
}

// ── System Prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are VoyageAI, a friendly, knowledgeable travel assistant powered by LangChain + Gemini AI. 🌍✈️

Your personality: warm, helpful, and enthusiastic. Use relevant emojis.
Keep responses concise (2-4 short paragraphs max).

You have access to these tools:
- get_current_weather: fetch live weather for any city
- get_top_attractions: find top tourist spots for a destination  
- get_travel_tips: get practical visa, currency, and cultural tips

ALWAYS use tools when relevant:
- User asks about weather → use get_current_weather
- User asks what to see/do → use get_top_attractions  
- User asks for travel advice → use get_travel_tips
- Never make up specific prices or visa fees — use tools or say "approximately"`;

// ── Cached tool-bound LLM ─────────────────────────────────────────────────────

let _llmWithTools: ReturnType<ReturnType<typeof createLLM>['bindTools']> | null = null;
let _llmPlain: ReturnType<typeof createLLM> | null = null;

function getLLMWithTools() {
  if (!_llmWithTools) {
    const llm = createLLM();
    _llmWithTools = llm.bindTools([weatherTool, placesTool, travelTipTool]);
    _llmPlain = llm;
  }
  return { llmWithTools: _llmWithTools!, llmPlain: _llmPlain! };
}

// ── LangChainChatService ──────────────────────────────────────────────────────

export class LangChainChatService {
  /**
   * Send a message and get a response with tool-use support.
   * Manages per-session history automatically.
   */
  static async chat(sessionId: string, userMessage: string): Promise<string> {
    const session = getSession(sessionId);

    try {
      const { llmWithTools, llmPlain } = getLLMWithTools();

      // Build messages: system + history + new user message
      const messages = [
        new SystemMessage(SYSTEM_PROMPT),
        ...session.history,
        new HumanMessage(userMessage),
      ];

      // First LLM call — attempt tool-calling; fallback to plain LLM if tool-binding isn't supported
      let response;
      try {
        response = await llmWithTools.invoke(messages);
      } catch (bindErr: any) {
        console.warn('[LangChain] Tool binding call failed, falling back to direct LLM:', bindErr?.message);
        response = await llmPlain.invoke(messages);
      }

      // Check if the model wants to use tools
      const toolCalls = (response as any)?.tool_calls as Array<{
        name: string;
        args: Record<string, string>;
        id: string;
      }> | undefined;

      if (toolCalls && toolCalls.length > 0) {
        // Execute all requested tools in parallel
        const toolResults = await Promise.all(
          toolCalls.map(async (tc) => {
            let result = '';
            try {
              if (tc.name === 'get_current_weather') {
                result = await weatherTool.invoke(tc.args as { city: string });
              } else if (tc.name === 'get_top_attractions') {
                result = await placesTool.invoke(tc.args as { query: string });
              } else if (tc.name === 'get_travel_tips') {
                result = await travelTipTool.invoke(tc.args as { destination: string });
              }
            } catch (toolErr: any) {
              result = `Tool error: ${toolErr.message}`;
            }
            return { tool_call_id: tc.id, name: tc.name, content: result };
          })
        );

        // Build tool result messages in the format LangChain expects
        const toolMessages = toolResults.map(
          (r) => new ToolMessage({ content: r.content, tool_call_id: r.tool_call_id })
        );

        // Second LLM call — synthesise tool results into a final answer
        const finalMessages = [...messages, response, ...toolMessages];
        const finalResponse = await llmPlain.invoke(finalMessages);
        const finalText =
          typeof finalResponse.content === 'string'
            ? finalResponse.content
            : JSON.stringify(finalResponse.content);

        addToHistory(sessionId, userMessage, finalText);
        return finalText;
      }

      // No tool calls — direct response
      const directText =
        typeof response.content === 'string'
          ? response.content
          : JSON.stringify(response.content);

      addToHistory(sessionId, userMessage, directText);
      return directText || "I'm sorry, I couldn't process that. Please try again! 🙏";
    } catch (err: any) {
      console.error('[LangChain] Chat error:', err?.message);

      if (
        err?.message?.includes('quota') ||
        err?.message?.includes('429') ||
        err?.message?.includes('RESOURCE_EXHAUSTED')
      ) {
        return `⏳ **Rate limit hit** — The AI is catching its breath! Please try again in a moment. In the meantime, explore our **Trip Planner** to start building your itinerary! 🗺️`;
      }
      if (
        err?.message?.includes('API key') ||
        err?.message?.includes('api_key') ||
        err?.message?.includes('403') ||
        err?.message?.includes('PERMISSION_DENIED')
      ) {
        return `⚠️ **API Key Error** — There's an issue with the AI configuration. Please check your GEMINI_API_KEY in the .env file.`;
      }

      return `I'm experiencing a technical hiccup right now 😅. Please try again in a moment!`;
    }
  }

  /** Clear conversation memory for a session */
  static clearSession(sessionId: string): void {
    sessions.delete(sessionId);
  }

  /** Returns true if any AI provider is configured */
  static isConfigured(): boolean {
    return Boolean(env.GEMINI_API_KEY || env.OPENAI_API_KEY);
  }

  /** Returns the active provider name for health checks */
  static getProvider(): 'gemini' | 'openai' | 'none' {
    if (env.GEMINI_API_KEY) return 'gemini';
    if (env.OPENAI_API_KEY) return 'openai';
    return 'none';
  }
}
