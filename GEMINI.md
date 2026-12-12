# VoyageAI — Project Context & Chatbot Architecture (GEMINI.md)

This document serves as persistent context for Antigravity / Gemini IDE and developers working on this codebase.

---

## 1. Project Overview & Tech Stack

- **Project Name:** VoyageAI (AI-powered Travel Platform)
- **Architecture:** Monorepo with separated `backend/` and `frontend/`
- **Frontend:** Next.js (App Router, React 19, TailwindCSS, Framer Motion, Lucide Icons) on port `3000`
- **Backend:** Node.js, Express, TypeScript (`tsx watch`), Prisma ORM, PostgreSQL on port `4000`
- **APIs & Integrations:**
  - AI Engine: **LangChain.js** (`langchain@1.5.11`, `@langchain/google-genai`, `@langchain/openai`, `@langchain/core`)
  - Weather: OpenWeather API (`OPENWEATHER_API_KEY` in `.env`)
  - Flights: RapidAPI Sky Scrapper (`RAPIDAPI_KEY` in `.env`)
  - Places/Maps: Google Places API (`GOOGLE_PLACES_API_KEY`)
  - Payments: Razorpay (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)

---

## 2. Core Rule: 100% Real Data Policy
- **NO MOCK DATA:** The user strictly mandates 100% real data across the application.
- Real live weather is fetched directly via OpenWeather API.
- Live travel assistance uses real AI inference (Google Gemini / OpenAI) and genuine travel knowledge.
- Do not add fake or mock fallback stubs for core user features.

---

## 3. Chatbot Migration: @google/genai → LangChain.js

### Motivation
The previous hand-rolled chat implementation using `@google/genai` suffered from chat history formatting issues, token mismatches, and auth errors. It was migrated cleanly to **LangChain.js** for robust session memory, tool calling, and multi-provider support.

### Scope Boundary (CRITICAL)
- **Migrated:** ONLY the chatbot pipeline ([`chat.controller.ts`](file:///d:/Travel%20Website%20Project/backend/src/controllers/chat.controller.ts), [`AIChatbot.tsx`](file:///d:/Travel%20Website%20Project/frontend/src/components/chat/AIChatbot.tsx), [`langchain.service.ts`](file:///d:/Travel%20Website%20Project/backend/src/services/langchain.service.ts)).
- **UNTOUCHED:** Itinerary generation ([`ai.service.ts`](file:///d:/Travel%20Website%20Project/backend/src/services/ai.service.ts)), payments, flight search, auth, bookings, and database schemas remain intact and working.

---

## 4. Chatbot Architecture Details

### Backend Service: `backend/src/services/langchain.service.ts`
- **Class:** `LangChainChatService`
- **Entry Point:** `LangChainChatService.chat(sessionId: string, userMessage: string): Promise<string>`
- **Memory Store:** In-memory `Map<string, SessionData>` keeping the last 20 messages per session with automated 2-hour TTL eviction running every 30 minutes.
- **Tools:**
  - `get_current_weather`: calls `WeatherService.getCurrentWeather` using live OpenWeather data.
  - `get_top_attractions`: calls `PlacesService.textSearch` or prompts real-world geographic knowledge.
  - `get_travel_tips`: provides actionable visa, currency, cultural, and seasonal advice.
- **Resilience:**
  - Calls `llmWithTools.invoke()`. If tool binding is unsupported or fails, automatically falls back to `llmPlain.invoke()` to guarantee a valid response.
  - Formats tool results using LangChain's `ToolMessage`.

### Backend Controller: `backend/src/controllers/chat.controller.ts`
- `POST /api/chat`: accepts `{ message: string, sessionId?: string }`.
- `GET /api/chat/health`: tests connectivity against Google Gemini or OpenAI and reports `{ ready: boolean, model: string, engine: 'langchain' }`.

### Frontend Component: `frontend/src/components/chat/AIChatbot.tsx`
- Persists a UUID `sessionId` in `sessionStorage` (`voyage_chat_session`).
- Floating chat widget with real-time connection status badge (`Gemini AI • Live` or offline indicator).
- Sends `{ message, sessionId }` to `/api/chat`.

---

## 5. Critical Troubleshooting & Environment Gotchas

### Google Gemini Model Names
- **`gemini-3.5-flash-lite`** (recommended, blazing fast, free tier, native tool calling support).
- **`gemini-3.1-flash-lite`** and **`gemini-3.8-flash`** are also supported active models.
- **Legacy Models (`gemini-1.5-flash`, `gemini-2.0-flash`, `gemini-2.5-flash`)** have been retired for new users on Google AI Studio's `v1beta` endpoints and will return `404 NOT_FOUND`.
- Default model across [`env.ts`](file:///d:/Travel%20Website%20Project/backend/src/config/env.ts), [`langchain.service.ts`](file:///d:/Travel%20Website%20Project/backend/src/services/langchain.service.ts), [`ai.service.ts`](file:///d:/Travel%20Website%20Project/backend/src/services/ai.service.ts), and [`.env`](file:///d:/Travel%20Website%20Project/.env) is set to `gemini-3.5-flash-lite`.

### Google API Key Format (`AQ.` vs `AIzaSy`)
- Google AI Studio issues new **Authorization Keys (`AQ...`)** that are bound to service accounts and must be passed via the `x-goog-api-key` header.
- `AQ.` keys are 100% supported by the official SDKs (`@google/genai`) and `@langchain/google-genai` when targeting active models (`gemini-3.5-flash-lite`).
- If a legacy project-level key starting with `AIzaSy...` is ever needed, it can be generated via Google Cloud Console under APIs & Services > Credentials.

### Modern LangChain (v1.x) Import Rules
- Subpaths `langchain/agents` and `langchain/memory` do **NOT** exist in LangChain v1.x.
- All core messages (`HumanMessage`, `AIMessage`, `SystemMessage`, `ToolMessage`) must be imported from `@langchain/core/messages`.
- Tools are constructed using `tool` from `@langchain/core/tools` with `zod` schemas.

---

## 6. How to Run Locally

### Start Backend
```powershell
cd "d:\Travel Website Project\backend"
npm run dev
# Runs on http://localhost:4000
```

### Start Frontend
```powershell
cd "d:\Travel Website Project\frontend"
npm run dev
# Runs on http://localhost:3000
```

### Check Chatbot Health
```powershell
curl http://localhost:4000/api/chat/health
```
