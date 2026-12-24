# Toki Moki

A project-first AI chat frontend and local API backend. Choose NVIDIA Nemotron 3.5 Lightning, Nemotron 3.5 Super VL, Gemma 4, ScaleDown Toolcall Fast, Toki Moki Sticky, GLM 5.3, or Model Trio through OpenRouter; Further's Claude + Gemini collaboration through Puter; Gemini through Google's official API; or GLM 5.3 Flash through Ollama Cloud.

Toki Moki Sticky uses Liquid LFM3-1.7B (`liquid/lfm-3-1.7b`) through OpenRouter; its Toki Moki Sticky identity is hardcoded in its instructions so it always remembers who it is, and it shows the full identity description when asked about the model. Settings offers Light and Dark themes and saves the choice in this browser.

## Setup

1. Use Node.js 24 or later (`.nvmrc` is set to 24).
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env`.
4. Set the server key for each mode you want to use: `OPENROUTER_API_KEY` for any OpenRouter model, `PUTER_AUTH_TOKEN` for Further, `GOOGLE_API_KEY` for Gemini, or `OLLAMA_API_KEY` for GLM Cloud. Never put credentials in frontend code or commit `.env`.
5. Run `npm run dev` to start the API server and Vite client together.

The client uses `/api/chat`; Vite proxies it to the local API server on port 3001. NVIDIA Nemotron 3.5 Lightning is the default model and uses OpenRouter's Chat Completions API with `OPENROUTER_API_KEY`; `OPENROUTER_NEMOTRON_MODEL` defaults to `nvidia/nemotron-3.5-lightning`. Other OpenRouter chat modes include Nemotron 3.5 Super VL (`nvidia/nemotron-3.5-super-vl`), Gemma 4 26B A4B (`google/gemma-4-26b-a4b-it`), Gemma 4 31B (`google/gemma-4-31b-it`), ScaleDown Toolcall Fast (`scaledown/toolcall-fast:free`), and GLM 5.3 (`z-ai/glm-5.3`). Model Trio runs Nemotron 3.5 Super VL, Gemma 4 26B A4B, and GLM 5.3 in parallel, then uses Nemotron Super VL for a synthesis call; it uses the shared `OPENROUTER_API_KEY`. Toolcall Fast uses a response tool schema and its generated answer is displayed as chat text; the app does not execute external tools. When a conversation mentions Toki Moki, the server adds detailed verified notes about the app's architecture, chat flow, model routing, deployment, and limitations to model context. `OPENROUTER_API_KEY` is shared by all OpenRouter models. Further mode calls Claude and Gemini through Puter, then synthesizes the responses through Puter. Its default model IDs are `anthropic/claude-sonnet-5-5` and `google/gemini-3.8-flash`; `FURTHER_MODEL` optionally overrides the synthesis model. Gemini-only mode calls Google's official `generateContent` API using `GOOGLE_API_KEY`; `GOOGLE_GEMINI_MODEL` defaults to `gemini-3.8-flash`. GLM 5.3 Flash mode calls Ollama Cloud's official `/api/chat` endpoint using `OLLAMA_API_KEY`; `OLLAMA_GLM_MODEL` defaults to `glm-5.3-flash:cloud`. Provider keys are used server-side only.

The backend has no user authentication or database yet. Chat history remains in browser memory, and the local API server is intended for development. Add authentication, rate limiting, and persistent storage before exposing it publicly.

## Production

Run `npm run build`, then `npm start` with Node.js 24+. The API listens on `PORT` (default 3001) and serves the built frontend from `dist`.

## Deploy to Vercel

Import the GitHub repository into Vercel and deploy with the included `vercel.json` settings. Add `OPENROUTER_API_KEY` for the default Nemotron mode, or the appropriate server key for other modes (`PUTER_AUTH_TOKEN`, `GOOGLE_API_KEY`, or `OLLAMA_API_KEY`) in the Vercel project settings. The chat and health endpoints run as Vercel functions at `/api/chat` and `/api/health`; the browser app is served from `dist`. Redeploy after changing environment variables. Keep keys out of frontend code and source control.
