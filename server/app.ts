import express, { type ErrorRequestHandler } from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ChatServiceError, generateChatReply, type ChatRequest } from "./chat-service.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/chat", async (request, response) => {
    try {
      const result = await generateChatReply(request.body as ChatRequest);
      response.json(result);
    } catch (error) {
      if (error instanceof ChatServiceError) {
        response.status(error.statusCode).json({ error: error.message });
        return;
      }

      console.error("Unexpected chat request failure:", error);
      response.status(500).json({ error: "The chat request could not be completed." });
    }
  });

  const clientBuild = resolve(process.cwd(), "dist");
  app.use(express.static(clientBuild));
  app.get("/", (_request, response, next) => {
    const indexFile = resolve(clientBuild, "index.html");
    if (existsSync(indexFile)) {
      response.sendFile(indexFile);
      return;
    }
    next();
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (typeof error === "object" && error !== null && "type" in error) {
      const type = error.type;
      if (type === "entity.parse.failed") {
        response.status(400).json({ error: "Request body must be valid JSON." });
        return;
      }
      if (type === "entity.too.large") {
        response.status(413).json({ error: "Request body is too large." });
        return;
      }
    }

    console.error("Unexpected API failure:", error);
    response.status(500).json({ error: "The request could not be completed." });
  };
  app.use(errorHandler);

  return app;
}
