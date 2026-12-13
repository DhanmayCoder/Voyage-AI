import { Request, Response } from 'express';
import { LangChainChatService } from '../services/langchain.service';
import { AIService } from '../services/ai.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const handleChat = asyncHandler(async (req: Request, res: Response) => {
  const { message, sessionId } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  // Use authenticated user ID as sessionId when available, otherwise use the
  // client-provided guest UUID (generated on frontend mount).
  const resolvedSessionId: string =
    (req as any).user?.id?.toString() ||
    (typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : 'guest-default');

  const aiResponse = await LangChainChatService.chat(resolvedSessionId, message.trim());
  sendSuccess(res, { reply: aiResponse });
});

// In-memory verification cache to avoid hammering Google's API on every client page load
let cachedHealthStatus: { ready: boolean; timestamp: number; keyError: string | null } | null = null;
const HEALTH_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Health check for the AI service.
 * Used by the frontend to show connection status.
 */
export const chatHealth = asyncHandler(async (_req: Request, res: Response) => {
  const geminiKey = process.env.GEMINI_API_KEY || '';
  const openaiKey = process.env.OPENAI_API_KEY || '';

  const provider = LangChainChatService.getProvider();
  const model = geminiKey
    ? (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite')
    : openaiKey
      ? (process.env.OPENAI_MODEL || 'gpt-4o-mini')
      : null;

  let ready = false;
  let keyError: string | null = null;

  if (geminiKey) {
    const now = Date.now();
    // Return cached ready status if still fresh
    if (cachedHealthStatus && now - cachedHealthStatus.timestamp < HEALTH_CACHE_TTL_MS) {
      ready = cachedHealthStatus.ready;
      keyError = cachedHealthStatus.keyError;
    } else {
      // Validate key
      try {
        const isNewFormat = geminiKey.startsWith('AQ.');
        const modelName = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
        const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
        const testUrl = isNewFormat ? baseUrl : `${baseUrl}?key=${geminiKey}`;

        const testRes = await fetch(testUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
            generationConfig: { maxOutputTokens: 5 },
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (testRes.ok) {
          ready = true;
          keyError = null;
        } else {
          const errData = (await testRes.json().catch(() => ({}))) as any;
          const errMsg: string = errData?.error?.message || `HTTP ${testRes.status}`;
          // Only treat as fatal key error if explicitly unauthenticated / invalid key
          if (testRes.status === 400 || testRes.status === 401 || testRes.status === 403) {
            keyError = errMsg;
            ready = false;
          } else {
            // Transient 503 / 429 spike — key is valid, model is temporarily busy
            ready = true;
            keyError = null;
          }
        }
      } catch (e: any) {
        // Network timeout / jitter — key is present, don't block user
        console.warn('[Health] Ping timed out or had network jitter:', e?.message);
        ready = true;
        keyError = null;
      }

      cachedHealthStatus = { ready, timestamp: now, keyError };
    }
  } else if (openaiKey) {
    ready = true;
  }

  res.json({
    success: true,
    data: {
      provider,
      model,
      ready,
      engine: 'langchain',
      ...(keyError && { keyError }),
    },
  });
});
