# Toki Moki

A project-first AI chat frontend and local API backend. Further sends each prompt to Claude and Gemini through Puter in parallel, then synthesizes their responses through Puter.

## Setup

1. Use Node.js 24 or later (`.nvmrc` is set to 24).
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `PUTER_AUTH_TOKEN` in `.env`. Never put credentials in frontend code or commit `.env`.
5. Run `npm run dev` to start the API server and Vite client together.

The client uses `/api/chat`; Vite proxies it to the local API server on port 3001. `PUTER_CLAUDE_MODEL` defaults to `anthropic/claude-sonnet-5-5`, and `PUTER_GEMINI_MODEL` defaults to `google/gemini-3.8-flash`. Both models and Further's synthesis use Puter. Optionally set `FURTHER_MODEL` to choose a different Puter model for synthesis; by default it uses the configured Gemini model.

The backend has no user authentication or database yet. Chat history remains in browser memory, and the local API server is intended for development. Add authentication, rate limiting, and persistent storage before exposing it publicly.

## Production

Run `npm run build`, then `npm start` with Node.js 24+. The API listens on `PORT` (default 3001) and serves the built frontend from `dist`.

## Deploy to Vercel

Import the GitHub repository into Vercel and deploy with the included `vercel.json` settings. Add `PUTER_AUTH_TOKEN` in the Vercel project environment variables for Production and Preview deployments as needed. The chat and health endpoints run as Vercel functions at `/api/chat` and `/api/health`; the browser app is served from `dist`. Redeploy after changing environment variables. Keep the token out of frontend code and source control.
