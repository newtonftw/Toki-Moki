import assert from "node:assert/strict";
import test from "node:test";
import {
  ChatServiceError,
  generateChatReply,
  type ChatRequest,
} from "./chat-service.js";

const configuredEnvironment = {
  ANTHROPIC_API_KEY: "test-anthropic-key",
  ANTHROPIC_MODEL: "test-claude-model",
  OPENAI_API_KEY: "test-openai-key",
  OPENAI_MODEL: "test-openai-model",
  FURTHER_PROVIDER: "openai",
};

test("runs both models and returns Further's synthesized response", async () => {
  const calls: string[] = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url.includes("anthropic.com") ? "anthropic" : "openai");
    const requestBody = JSON.parse(String(init?.body)) as {
      messages?: Array<{ content?: string }>;
    };
    const isSynthesis = requestBody.messages?.some((message) =>
      message.content?.includes("Claude Fable 5.2 response:"),
    );

    if (url.includes("anthropic.com")) {
      return new Response(
        JSON.stringify({
          content: [{ type: "text", text: "Claude's candidate answer" }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: isSynthesis
                ? "Further's synthesized answer"
                : "ChatGPT's candidate answer",
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const request: ChatRequest = {
    projectId: "project-one",
    prompt: "Help me plan the launch.",
    history: [{ role: "user", content: "We are building a chat app." }],
  };
  const result = await generateChatReply(request, {
    env: configuredEnvironment,
    fetchImpl: fakeFetch,
  });

  assert.equal(result.answer, "Further's synthesized answer");
  assert.equal(result.orchestrator, "Further");
  assert.deepEqual(result.contributors, ["Claude Fable 5.2", "ChatGPT Luma"]);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls.slice(0, 2).sort(), ["anthropic", "openai"]);
  assert.equal(calls[2], "openai");
});

test("returns a setup error when model credentials or IDs are missing", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello" },
      { env: {}, fetchImpl: fetch },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("ANTHROPIC_API_KEY") &&
      error.message.includes("OPENAI_MODEL"),
  );
});
