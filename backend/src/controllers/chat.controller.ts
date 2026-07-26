import { Request, Response } from 'express';
import { AIService } from '../services/ai.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const handleChat = asyncHandler(async (req: Request, res: Response) => {
  const { message, history } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  // Let errors propagate with real messages — no more silent fallback
  const aiResponse = await AIService.generateChatResponse(message.trim(), history || []);
  sendSuccess(res, { reply: aiResponse });
});

/**
 * Health check for the AI/Gemini service.
 * Used by the frontend to show connection status.
 */
export const chatHealth = asyncHandler(async (_req: Request, res: Response) => {
  const geminiKey = process.env.GEMINI_API_KEY || '';
  const openaiKey = process.env.OPENAI_API_KEY || '';

  const provider = geminiKey ? 'gemini' : openaiKey ? 'openai' : 'none';
  const model = geminiKey
    ? (process.env.GEMINI_MODEL || 'gemini-2.0-flash')
    : openaiKey
    ? (process.env.OPENAI_MODEL || 'gpt-4o-mini')
    : null;

  // Quick ping to Gemini to confirm the key actually works
  let ready = false;
  let keyError: string | null = null;

  if (geminiKey) {
    try {
      const isNewFormat = geminiKey.startsWith('AQ.');
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const testUrl = isNewFormat ? baseUrl : `${baseUrl}?key=${geminiKey}`;
      const authHeaders: Record<string, string> = isNewFormat
        ? { 'Authorization': `Bearer ${geminiKey}`, 'x-goog-api-key': geminiKey }
        : {};

      const testRes = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
          generationConfig: { maxOutputTokens: 5 },
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (testRes.ok) {
        ready = true;
      } else {
        const errData = await testRes.json().catch(() => ({}));
        keyError = errData?.error?.message || `HTTP ${testRes.status}`;
        console.warn('[Gemini health] Key test failed:', keyError);
      }
    } catch (e: any) {
      keyError = e?.message || 'Network error';
      console.warn('[Gemini health] Ping failed:', keyError);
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
      ...(keyError && { keyError }),
    },
  });
});
