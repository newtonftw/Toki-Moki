import assert from "node:assert/strict";
import test from "node:test";
import {
  ChatServiceError,
  generateChatReply,
  type ChatRequest,
} from "./chat-service.js";

const configuredEnvironment = {
  PUTER_AUTH_TOKEN: "test-puter-token",
  PUTER_CLAUDE_MODEL: "anthropic/claude-sonnet-5-5",
  PUTER_GEMINI_MODEL: "google/gemini-3.8-flash",
};

test("runs both models and returns Further's synthesized response", async () => {
  const calls: Array<{ model: string; system: string }> = [];

  const request: ChatRequest = {
    projectId: "project-one",
    prompt: "Help me plan the launch.",
    history: [{ role: "user", content: "We are building a chat app." }],
  };
  const result = await generateChatReply(request, {
    env: configuredEnvironment,
    puterChat: async ({ model, system }) => {
      calls.push({ model, system });
      if (system.includes("You are Claude Fable 5.2")) {
        return "Claude's candidate answer";
      }
      if (system.includes("You are Gemini")) {
        return "Gemini's candidate answer";
      }
      assert.ok(system.includes("You are Further"));
      return "Further's synthesized answer";
    },
  });

  assert.equal(result.answer, "Further's synthesized answer");
  assert.equal(result.orchestrator, "Further");
  assert.deepEqual(result.contributors, ["Claude Fable 5.2", "Gemini"]);
  assert.equal(calls.length, 3);
  assert.deepEqual(
    calls.slice(0, 2).map(({ model }) => model).sort(),
    ["anthropic/claude-sonnet-5-5", "google/gemini-3.8-flash"],
  );
  assert.equal(calls[2].model, "google/gemini-3.8-flash");
});

test("returns a setup error when the Puter token is missing", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("PUTER_AUTH_TOKEN"),
  );
});
