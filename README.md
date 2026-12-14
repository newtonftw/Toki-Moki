# Toki Moki

A project-first AI chat frontend and local API backend. Further sends each prompt to Anthropic and OpenAI in parallel, then uses a configured synthesis model to combine their responses.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Set the Anthropic/OpenAI API keys and actual provider model IDs in `.env`. Never put keys in frontend code or commit `.env`.
4. Run `npm run dev` to start the API server and Vite client together.

The client uses `/api/chat`; Vite proxies it to the local API server on port 3001. Set `FURTHER_PROVIDER` and optionally `FURTHER_MODEL` to choose which configured provider/model performs the synthesis step. If `FURTHER_MODEL` is blank, the selected provider's configured model is used.

The backend has no user authentication or database yet. Chat history remains in browser memory, and the local API server is intended for development. Add authentication, rate limiting, and persistent storage before exposing it publicly.

## Production

Run `npm run build`, then `npm start`. The API listens on `PORT` (default 3001) and serves the built frontend from `dist`.
