# Toki Moki

A project-first AI chat frontend and local API backend. Choose Further's Claude + Gemini collaboration through Puter, Gemini-only through Google's official API, or GLM 5.3 Flash through Ollama Cloud.

## Setup

1. Use Node.js 24 or later (`.nvmrc` is set to 24).
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `PUTER_AUTH_TOKEN` for Further mode, `GOOGLE_API_KEY` for Gemini-only mode, and/or `OLLAMA_API_KEY` for GLM 5.3 Flash. Never put credentials in frontend code or commit `.env`.
5. Run `npm run dev` to start the API server and Vite client together.

The client uses `/api/chat`; Vite proxies it to the local API server on port 3001. Further mode calls Claude and Gemini through Puter, then synthesizes the responses through Puter. Its default model IDs are `anthropic/claude-sonnet-5-5` and `google/gemini-3.8-flash`; `FURTHER_MODEL` optionally overrides the synthesis model. Gemini-only mode calls Google's official `generateContent` API using `GOOGLE_API_KEY`; `GOOGLE_GEMINI_MODEL` defaults to `gemini-3.8-flash`. GLM 5.3 Flash mode calls Ollama Cloud's official `/api/chat` endpoint using `OLLAMA_API_KEY`; `OLLAMA_GLM_MODEL` defaults to `glm-5.3-flash:cloud`. Create an Ollama API key at [ollama.com/settings/keys](https://ollama.com/settings/keys). Keys are used server-side only.

The backend has no user authentication or database yet. Chat history remains in browser memory, and the local API server is intended for development. Add authentication, rate limiting, and persistent storage before exposing it publicly.

## Production

Run `npm run build`, then `npm start` with Node.js 24+. The API listens on `PORT` (default 3001) and serves the built frontend from `dist`.

## Deploy to Vercel

Import the GitHub repository into Vercel and deploy with the included `vercel.json` settings. Add `PUTER_AUTH_TOKEN` for Further mode, `GOOGLE_API_KEY` for Gemini-only mode, and/or `OLLAMA_API_KEY` for GLM 5.3 Flash mode in the Vercel project environment variables for the deployments you use. The chat and health endpoints run as Vercel functions at `/api/chat` and `/api/health`; the browser app is served from `dist`. Redeploy after changing environment variables. Keep keys out of frontend code and source control.
