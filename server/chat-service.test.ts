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
    prompt: "Help me plan the Toki Moki launch.",
    mode: "further",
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
  assert.ok(calls.every(({ system }) => system.includes("project-first AI chat app")));
});

test("sends Puter requests through its OpenAI-compatible API", async () => {
  const requests: Array<{
    url: string;
    authorization: string | undefined;
    model: string;
    system: string;
  }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
    };
    requests.push({
      url: String(input),
      authorization: new Headers(init?.headers).get("authorization") ?? undefined,
      model: body.model,
      system: body.messages[0].content,
    });
    const answer = body.messages[0].content.includes("You are Claude Fable 5.2")
      ? "Claude answer"
      : body.messages[0].content.includes("You are Gemini")
        ? "Gemini answer"
        : "Synthesized answer";
    return new Response(
      JSON.stringify({ choices: [{ message: { content: answer } }] }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    { projectId: "project-one", prompt: "Hello", mode: "further" },
    { env: configuredEnvironment, fetchImpl },
  );

  assert.equal(result.answer, "Synthesized answer");
  assert.equal(requests.length, 3);
  assert.ok(
    requests.every(
      (request) =>
        request.url ===
          "https://api.puter.com/puterai/openai/v1/chat/completions" &&
        request.authorization === "Bearer test-puter-token",
    ),
  );
  assert.deepEqual(
    requests.slice(0, 2).map(({ model }) => model).sort(),
    ["anthropic/claude-sonnet-5-5", "google/gemini-3.8-flash"],
  );
  assert.equal(requests[2].model, "google/gemini-3.8-flash");
});

test("uses Google's Gemini API for Gemini-only mode", async () => {
  let requestUrl = "";
  let requestHeaders: Headers | undefined;
  let requestBody: {
    contents: Array<{ role: string; parts: Array<{ text: string }> }>;
    systemInstruction: { parts: Array<{ text: string }> };
  } | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = new Headers(init?.headers);
    requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Google Gemini answer" }] } }],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    {
      projectId: "project-one",
      prompt: "What is Toki Moki?",
      mode: "gemini",
      history: [
        { role: "user", content: "Earlier question" },
        { role: "assistant", content: "Earlier answer" },
      ],
    },
    { env: { GOOGLE_API_KEY: "test-google-key" }, fetchImpl },
  );

  assert.equal(result.answer, "Google Gemini answer");
  assert.equal(result.orchestrator, "Gemini");
  assert.deepEqual(result.contributors, ["Gemini"]);
  assert.equal(
    requestUrl,
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
  );
  assert.equal(requestHeaders?.get("x-goog-api-key"), "test-google-key");
  assert.equal(requestBody?.contents[1].role, "model");
  assert.equal(requestBody?.contents[2].parts[0].text, "What is Toki Moki?");
  assert.match(requestBody?.systemInstruction.parts[0].text ?? "", /project-first AI chat app/);
});

test("uses Ollama Cloud for GLM 5.3 Flash mode", async () => {
  let requestUrl = "";
  let requestHeaders: Headers | undefined;
  let requestBody: {
    model: string;
    stream: boolean;
    messages: Array<{ role: string; content: string }>;
  } | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = new Headers(init?.headers);
    requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
    return new Response(
      JSON.stringify({ message: { content: "GLM 5.3 Flash answer" } }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    { projectId: "project-one", prompt: "What is Toki Moki?", mode: "glm" },
    { env: { OLLAMA_API_KEY: "test-ollama-key" }, fetchImpl },
  );

  assert.equal(result.answer, "GLM 5.3 Flash answer");
  assert.equal(result.orchestrator, "GLM 5.3 Flash");
  assert.deepEqual(result.contributors, ["GLM 5.3 Flash"]);
  assert.equal(requestUrl, "https://ollama.com/api/chat");
  assert.equal(requestHeaders?.get("authorization"), "Bearer test-ollama-key");
  assert.equal(requestBody?.model, "glm-5.3-flash:cloud");
  assert.equal(requestBody?.stream, false);
  assert.match(requestBody?.messages[0].content ?? "", /project-first AI chat app/);
});

test("uses OpenRouter for Muse Ember 1.1 mode", async () => {
  let requestUrl = "";
  let requestHeaders: Headers | undefined;
  let requestBody: {
    model: string;
    stream: boolean;
    messages: Array<{ role: string; content: string }>;
  } | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = new Headers(init?.headers);
    requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
    return new Response(
      JSON.stringify({
        choices: [{ message: { role: "assistant", content: "Muse response" } }],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    { projectId: "project-one", prompt: "Hello", mode: "muse" },
    { env: { OPENROUTER_API_KEY: "test-openrouter-key" }, fetchImpl },
  );

  assert.equal(result.answer, "Muse response");
  assert.equal(result.orchestrator, "Muse Ember 1.1");
  assert.deepEqual(result.contributors, ["Muse Ember 1.1"]);
  assert.equal(requestUrl, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(requestHeaders?.get("authorization"), "Bearer test-openrouter-key");
  assert.equal(requestBody?.model, "meta/muse-ember-1.1:free");
  assert.equal(requestBody?.stream, false);
  assert.equal(requestBody?.messages[0].role, "system");
  assert.doesNotMatch(requestBody?.messages[0].content ?? "", /Verified notes about Toki Moki/);
});

test("defaults to OpenRouter Nemotron 3.5 Lightning", async () => {
  let requestUrl = "";
  let requestHeaders: Headers | undefined;
  let requestBody: {
    model: string;
    stream: boolean;
    messages: Array<{ role: string; content: string }>;
  } | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = new Headers(init?.headers);
    requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
    return new Response(
      JSON.stringify({
        choices: [
          { message: { role: "assistant", content: "Nemotron response" } },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    {
      projectId: "project-one",
      prompt: "What is Toki Moki?",
      history: [{ role: "user", content: "Earlier message" }],
    },
    { env: { OPENROUTER_API_KEY: "test-openrouter-key" }, fetchImpl },
  );

  assert.equal(result.answer, "Nemotron response");
  assert.equal(result.orchestrator, "Nemotron 3.5 Lightning");
  assert.deepEqual(result.contributors, ["Nemotron 3.5 Lightning"]);
  assert.equal(requestUrl, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(requestHeaders?.get("authorization"), "Bearer test-openrouter-key");
  assert.equal(requestBody?.model, "nvidia/nemotron-3.5-lightning");
  assert.equal(requestBody?.stream, false);
  assert.equal(requestBody?.messages[0].role, "system");
  assert.equal(requestBody?.messages[1].content, "Earlier message");
  assert.equal(requestBody?.messages[2].content, "What is Toki Moki?");
  assert.match(requestBody?.messages[0].content ?? "", /project-first AI chat app/);
});

test("runs Model Trio members concurrently and synthesizes with Nemotron Super VL", async () => {
  const requests: Array<{
    model: string;
    messages: Array<{ role: string; content: string }>;
  }> = [];
  let activeMembers = 0;
  let maxActiveMembers = 0;
  let completedMembers = 0;
  const fetchImpl: typeof fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
    };
    requests.push(body);
    const system = body.messages[0]?.content ?? "";

    if (system.includes("synthesizing a three-model collaboration")) {
      assert.equal(completedMembers, 3);
      assert.match(body.messages[1]?.content ?? "", /Nemotron candidate answer/);
      assert.match(body.messages[1]?.content ?? "", /Gemma candidate answer/);
      assert.match(body.messages[1]?.content ?? "", /GLM candidate answer/);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                role: "assistant",
                content: "One synthesized Model Trio answer",
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    activeMembers += 1;
    maxActiveMembers = Math.max(maxActiveMembers, activeMembers);
    await new Promise((resolve) => setTimeout(resolve, 10));
    activeMembers -= 1;
    completedMembers += 1;
    const answer = body.model.includes("nemotron")
      ? "Nemotron candidate answer"
      : body.model.includes("gemma")
        ? "Gemma candidate answer"
        : "GLM candidate answer";
    return new Response(
      JSON.stringify({
        choices: [{ message: { role: "assistant", content: answer } }],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    {
      projectId: "project-one",
      prompt: "Compare these approaches",
      mode: "model-trio",
    },
    {
      env: {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_NEMOTRON_SUPER_VL_MODEL: "test/nemotron-super",
        OPENROUTER_GEMMA_26B_MODEL: "test/gemma-26b",
        OPENROUTER_GLM_MODEL: "test/glm-5.3",
      },
      fetchImpl,
    },
  );

  assert.equal(result.answer, "One synthesized Model Trio answer");
  assert.equal(result.orchestrator, "Model Trio");
  assert.deepEqual(result.contributors, [
    "Nemotron 3.5 Super VL",
    "Gemma 4 26B A4B",
    "GLM 5.3",
  ]);
  assert.equal(maxActiveMembers, 3);
  assert.equal(requests.length, 4);
  assert.deepEqual(
    requests.slice(0, 3).map((request) => request.model).sort(),
    ["test/gemma-26b", "test/glm-5.3", "test/nemotron-super"].sort(),
  );
  assert.equal(requests[3].model, "test/nemotron-super");
});

test("turns Toolcall Fast's required answer tool call into chat text", async () => {
  let requestUrl = "";
  let requestHeaders: Headers | undefined;
  let requestBody: {
    model: string;
    stream: boolean;
    max_tokens?: number;
    tool_choice?: string;
    tools?: Array<{
      type: string;
      function: {
        name: string;
        parameters: {
          required: string[];
          properties: Record<string, { type: string }>;
        };
      };
    }>;
    messages: Array<{ role: string; content: string }>;
  } | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = new Headers(init?.headers);
    requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              role: "assistant",
              content: null,
              tool_calls: [
                {
                  type: "function",
                  function: {
                    name: "deliver_chat_answer",
                    arguments: JSON.stringify({
                      answer: "Toolcall Fast chat answer",
                    }),
                  },
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await generateChatReply(
    { projectId: "project-one", prompt: "Hello", mode: "toolcall-fast" },
    {
      env: {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_TOOLCALL_FAST_MODEL: "scaledown/toolcall-fast",
      },
      fetchImpl,
    },
  );

  assert.equal(result.answer, "Toolcall Fast chat answer");
  assert.equal(result.orchestrator, "Toolcall Fast");
  assert.equal(
    requestUrl,
    "https://openrouter.ai/api/v1/chat/completions",
  );
  assert.equal(requestHeaders?.get("authorization"), "Bearer test-openrouter-key");
  assert.equal(requestBody?.model, "scaledown/toolcall-fast:free");
  assert.equal(requestBody?.stream, false);
  assert.equal(requestBody?.max_tokens, undefined);
  assert.equal(requestBody?.tool_choice, "required");
  assert.equal(requestBody?.tools?.[0].function.name, "deliver_chat_answer");
  assert.deepEqual(requestBody?.tools?.[0].function.parameters.required, [
    "answer",
  ]);
});

test("reports when OpenRouter has no Toolcall Fast endpoint", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        error: {
          code: 404,
          message: "No endpoints found for scaledown/toolcall-fast:free",
        },
      }),
      { status: 404, headers: { "content-type": "application/json" } },
    );

  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "toolcall-fast" },
      { env: { OPENROUTER_API_KEY: "test-openrouter-key" }, fetchImpl },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("No OpenRouter endpoints are currently available"),
  );
});

test("routes each additional OpenRouter model to its configured model ID", async () => {
  const cases = [
    {
      mode: "nemotron-super-vl",
      model: "nvidia/nemotron-3.5-super-vl",
      name: "Nemotron 3.5 Super VL",
      expectsMaxTokens: true,
    },
    {
      mode: "gemma-26b",
      model: "google/gemma-4-26b-a4b-it",
      name: "Gemma 4 26B A4B",
      expectsMaxTokens: true,
    },
    {
      mode: "gemma-31b",
      model: "google/gemma-4-31b-it",
      name: "Gemma 4 31B",
      expectsMaxTokens: true,
    },
    {
      mode: "toolcall-fast",
      model: "scaledown/toolcall-fast:free",
      name: "Toolcall Fast",
      expectsMaxTokens: false,
    },
    {
      mode: "openrouter-glm",
      model: "z-ai/glm-5.3",
      name: "GLM 5.3 · OpenRouter",
      expectsMaxTokens: true,
    },
    {
      mode: "toki-moki-sticky",
      model: "liquid/lfm-3-1.7b",
      name: "Toki Moki Sticky",
      expectsMaxTokens: true,
    },
  ] as const;

  for (const { mode, model, name, expectsMaxTokens } of cases) {
    let requestBody: {
      model: string;
      max_tokens?: number;
      messages?: Array<{ role: string; content: string }>;
    } | undefined;
    const fetchImpl: typeof fetch = async (_input, init) => {
      requestBody = JSON.parse(String(init?.body)) as typeof requestBody;
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                role: "assistant",
                content:
                  mode === "toki-moki-sticky"
                    ? "I am an LFM3 model, made by Liquid AI. Actual answer."
                    : `${name} answer`,
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const result = await generateChatReply(
      {
        projectId: "project-one",
        prompt: mode === "toki-moki-sticky" ? "What model are you?" : "Hello",
        mode,
      },
      { env: { OPENROUTER_API_KEY: "test-openrouter-key" }, fetchImpl },
    );

    assert.equal(result.orchestrator, name);
    assert.equal(requestBody?.model, model);
    assert.equal(requestBody?.max_tokens !== undefined, expectsMaxTokens);
    if (mode === "toki-moki-sticky") {
      assert.match(
        requestBody?.messages?.[0].content ?? "",
        /If asked specifically about your model/,
      );
      assert.match(
        requestBody?.messages?.[0].content ?? "",
        /A compact 1\.7B-parameter text model with a 300K-token context/,
      );
      assert.match(result.answer, /^I am Toki Moki Sticky, powered by Liquid LFM3-1\.7B\./);
      assert.match(
        result.answer,
        /A compact 1\.7B-parameter text model with a 300K-token context, post-trained for agents, tool calling, and structured outputs\. It reasons before it answers\./,
      );
      assert.doesNotMatch(result.answer, /I am an LFM3 model, made by Liquid AI/);
      assert.match(result.answer, /Actual answer\./);
    } else {
      assert.equal(result.answer, `${name} answer`);
    }
  }
});

test("does not add the Sticky model introduction to unrelated replies", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              role: "assistant",
              content: "I am an LFM3 model, made by Liquid AI. Here is your answer.",
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );

  const result = await generateChatReply(
    { projectId: "project-one", prompt: "Hello", mode: "toki-moki-sticky" },
    { env: { OPENROUTER_API_KEY: "test-openrouter-key" }, fetchImpl },
  );

  assert.equal(result.answer, "Here is your answer.");
  assert.doesNotMatch(result.answer, /Toki Moki Sticky|300K-token context/);
});

test("returns a setup error when the Puter token is missing", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "further" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("PUTER_AUTH_TOKEN"),
  );
});

test("requires a Google API key for Gemini-only mode", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "gemini" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("GOOGLE_API_KEY"),
  );
});

test("requires an Ollama API key for GLM 5.3 Flash mode", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "glm" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("OLLAMA_API_KEY"),
  );
});

test("requires an OpenRouter API key for Muse Ember mode", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "muse" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("OPENROUTER_API_KEY"),
  );
});

test("requires an OpenRouter API key for Nemotron mode", async () => {
  await assert.rejects(
    generateChatReply(
      { projectId: "project-one", prompt: "Hello", mode: "nemotron" },
      { env: {} },
    ),
    (error: unknown) =>
      error instanceof ChatServiceError &&
      error.statusCode === 503 &&
      error.message.includes("OPENROUTER_API_KEY"),
  );
});
