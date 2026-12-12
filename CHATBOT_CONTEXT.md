# VoyageAI — Chatbot Migration & Operational Context

This file documents the full history, architectural changes, debugging findings, and operational steps for the VoyageAI chatbot system.

---

## 1. Background & Problem Statement
- **Original Setup:** The chatbot previously used the `@google/genai` client directly. Chat history format mismatches, multi-turn role alternating constraints, and auth issues caused frequent crashes and errors.
- **Decision:** Revamp the chatbot pipeline using **LangChain.js** (`langchain`, `@langchain/google-genai`, `@langchain/openai`, `@langchain/core`) to achieve reliable session memory, dynamic tool execution, and clear separation of concerns.
- **Safety Boundary:** All other systems (Itinerary generation in `AIService`, Flight searches via RapidAPI, Razorpay payments, User authentication, Prisma DB models) remained strictly untouched.

---

## 2. Changes Implemented

### 1. LangChain Packages
Installed in `backend/`:
- `langchain@1.5.11`
- `@langchain/google-genai`
- `@langchain/openai`
- `@langchain/core`
- `zod`

### 2. Service Architecture (`backend/src/services/langchain.service.ts`)
- **`LangChainChatService`**: Main service class exporting `chat(sessionId, userMessage)`.
- **Per-Session History**: In-memory `Map<string, SessionData>` storing up to 20 messages per session with automatic 2-hour TTL eviction running every 30 minutes.
- **Tools**:
  - `get_current_weather`: Fetches live weather from OpenWeather via `WeatherService.getCurrentWeather`.
  - `get_top_attractions`: Looks up tourist attractions or triggers real destination recommendations.
  - `get_travel_tips`: Provides real-world practical travel advice.
- **Parallel Tool Execution**: Tools are invoked in parallel, results wrapped in `ToolMessage`, and synthesized into a final answer.
- **Fault-Tolerant Invocation**: If tool-binding is unsupported by the model or key, the service falls back to direct prompt answering (`llmPlain.invoke`) so the user never receives a blank or broken response.

### 3. API Controller (`backend/src/controllers/chat.controller.ts`)
- **`handleChat`**: Reads `{ message, sessionId }`. Determines `sessionId` from `req.user.id` or the frontend-generated guest UUID.
- **`chatHealth`**: Pings the provider to check model availability and reports readiness status.

### 4. Frontend Component (`frontend/src/components/chat/AIChatbot.tsx`)
- **Session Management**: Automatically creates and stores a persistent guest UUID in `sessionStorage` (`voyage_chat_session`).
- **Real-Time Status**: Displays connection state (`Gemini AI • Live` or offline indicator).
- **Clean Communication**: Sends only `{ message, sessionId }`, avoiding transmitting bulky history arrays over the network.

---

## 3. Root Cause Analysis of Previous Failures

| Issue | Root Cause | Resolution |
|---|---|---|
| **`404 NOT_FOUND` on chat calls** | Code specified `gemini-2.5-flash`, which does not exist in public Google AI Studio APIs. | Changed default model to `gemini-1.5-flash` in `env.ts`, `langchain.service.ts`, `chat.controller.ts`, and `.env`. |
| **`503 UNAVAILABLE` / Auth errors** | Key in `.env` started with `AQ.` (an internal/preview token) instead of standard `AIzaSy...`. | Documented requirement for official Google AI Studio key starting with `AIzaSy...`. |
| **IDE 503 Capacity Error** | The IDE model setting was switched to `gemini-3.8-flash-high`, which was under temporary server load. | Switch IDE model to Claude or stable Gemini models. |
| **LangChain Import Errors** | Attempting to import from `langchain/agents` or `langchain/memory` in LangChain v1.x where those subpaths no longer exist. | Imported directly from `@langchain/core/messages`, `@langchain/core/tools`, `@langchain/core/prompts`. |

---

## 4. Requirement: 100% Real Data
- **No Mock Data:** The application must strictly use 100% real data.
- **Live Weather:** OpenWeather key (`OPENWEATHER_API_KEY`) is active and provides live real-time conditions.
- **AI Inference:** Real live LLM completions using Google Gemini or OpenAI.

---

## 5. Quick Reference Commands

### Running Backend
```powershell
cd "d:\Travel Website Project\backend"
npm run dev
```

### Running Frontend
```powershell
cd "d:\Travel Website Project\frontend"
npm run dev
```
