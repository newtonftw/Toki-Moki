import type { IncomingMessage, ServerResponse } from "node:http";
import {
  ChatServiceError,
  generateChatReply,
  type ChatRequest,
} from "../server/chat-service.js";

type VercelRequest = IncomingMessage & { body?: unknown };

export const config = { maxDuration: 60 };

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify(body));
}

export default async function handler(
  request: VercelRequest,
  response: ServerResponse,
) {
  if (request.method !== "POST") {
    response.setHeader("allow", "POST");
    sendJson(response, 405, { error: "Method not allowed." });
    return;
  }

  try {
    const result = await generateChatReply(request.body as ChatRequest);
    sendJson(response, 200, result);
  } catch (error) {
    if (error instanceof ChatServiceError) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }

    console.error("Unexpected chat request failure:", error);
    sendJson(response, 500, {
      error: "The chat request could not be completed.",
    });
  }
}
