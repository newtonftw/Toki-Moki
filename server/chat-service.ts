export type ChatRole = "user" | "assistant";

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  projectId: string;
  prompt: string;
  history?: ChatTurn[];
  mode?: "further" | "gemini" | "glm" | "muse";
}

export interface ChatResponse {
  answer: string;
  projectId: string;
  orchestrator: "Further" | "Gemini" | "GLM 5.3 Flash" | "Muse Ember 1.1";
  contributors: string[];
}

type Environment = Record<string, string | undefined>;

interface ModelConfiguration {
  puterAuthToken: string;
  puterClaudeModel: string;
  puterGeminiModel: string;
  furtherModel: string;
}

interface PuterChatInput {
  authToken: string;
  model: string;
  system: string;
  messages: ProviderMessage[];
}

interface ServiceDependencies {
  env?: Environment;
  fetchImpl?: typeof fetch;
  puterChat?: (input: PuterChatInput) => Promise<string>;
}

interface ProviderMessage {
  role: ChatRole;
  content: string;
}

export class ChatServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "ChatServiceError";
  }
}

const MAX_PROMPT_LENGTH = 6000;
const MAX_HISTORY_LENGTH = 16;
const MAX_TURN_LENGTH = 4000;
function readConfiguration(env: Environment): ModelConfiguration {
  const missing: string[] = [];
  if (!env.PUTER_AUTH_TOKEN?.trim()) missing.push("PUTER_AUTH_TOKEN");
  if (missing.length > 0) {
    throw new ChatServiceError(
      `Configure these server environment values before chatting: ${missing.join(", ")}.`,
      503,
    );
  }

  const puterClaudeModel =
    env.PUTER_CLAUDE_MODEL?.trim() || "anthropic/claude-sonnet-5-5";
  const puterGeminiModel =
    env.PUTER_GEMINI_MODEL?.trim() || "google/gemini-3.8-flash";
  const furtherModel = env.FURTHER_MODEL?.trim() || puterGeminiModel;

  return {
    puterAuthToken: env.PUTER_AUTH_TOKEN!.trim(),
    puterClaudeModel,
    puterGeminiModel,
    furtherModel: furtherModel!.trim(),
  };
}

function normalizeHistory(history: ChatTurn[] | undefined): ProviderMessage[] {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-MAX_HISTORY_LENGTH)
    .filter(
      (turn): turn is ChatTurn =>
        Boolean(turn) &&
        (turn.role === "user" || turn.role === "assistant") &&
        typeof turn.content === "string",
    )
    .map((turn) => ({
      role: turn.role,
      content: turn.content.trim().slice(0, MAX_TURN_LENGTH),
    }))
    .filter((turn) => turn.content.length > 0);
}

function getProviderError(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) {
    return undefined;
  }
  const error = payload.error;
  if (typeof error === "string") return error.slice(0, 180);
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = error.message;
    if (typeof message === "string") return message.slice(0, 180);
  }
  return undefined;
}

async function callGoogleGemini(
  apiKey: string,
  model: string,
  system: string,
  messages: ProviderMessage[],
  fetchImpl: typeof fetch,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        generationConfig: { maxOutputTokens: 1200 },
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network error";
    console.error(
      `Google Gemini request failed for model ${model}: ${detail
        .split(apiKey)
        .join("[redacted]")
        .slice(0, 500)}`,
    );
    throw new ChatServiceError(
      `Google Gemini request failed. Check GOOGLE_API_KEY and the configured model (${model}).`,
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ChatServiceError("Google Gemini returned an invalid response.", 502);
  }

  if (!response.ok) {
    const detail = getProviderError(payload);
    const safeDetail = (detail || `HTTP ${response.status}`)
      .split(apiKey)
      .join("[redacted]")
      .slice(0, 500);
    console.error(`Google Gemini request failed for model ${model}: ${safeDetail}`);
    throw new ChatServiceError(
      `Google Gemini request failed (${response.status}). Check the Google API key and model access.`,
      502,
    );
  }

  const candidates =
    typeof payload === "object" && payload !== null && "candidates" in payload
      ? payload.candidates
      : undefined;
  const firstCandidate = Array.isArray(candidates) ? candidates[0] : undefined;
  const content =
    typeof firstCandidate === "object" && firstCandidate !== null && "content" in firstCandidate
      ? firstCandidate.content
      : undefined;
  const parts =
    typeof content === "object" && content !== null && "parts" in content
      ? content.parts
      : undefined;
  const answer = Array.isArray(parts)
    ? parts
        .filter(
          (part): part is { text: string } =>
            typeof part === "object" &&
            part !== null &&
            "text" in part &&
            typeof part.text === "string",
        )
        .map((part) => part.text)
        .join("")
        .trim()
    : "";
  if (!answer) {
    throw new ChatServiceError("Google Gemini returned no text response.", 502);
  }
  return answer;
}

async function callOllamaCloud(
  apiKey: string,
  model: string,
  messages: ProviderMessage[],
  fetchImpl: typeof fetch,
): Promise<string> {
  let response: Response;
  try {
    response = await fetchImpl("https://ollama.com/api/chat", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network error";
    console.error(
      `Ollama Cloud request failed for model ${model}: ${detail
        .split(apiKey)
        .join("[redacted]")
        .slice(0, 500)}`,
    );
    throw new ChatServiceError(
      `Ollama Cloud request failed. Check OLLAMA_API_KEY and the configured model (${model}).`,
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ChatServiceError("Ollama Cloud returned an invalid response.", 502);
  }

  if (!response.ok) {
    const detail = getProviderError(payload);
    const safeDetail = (detail || `HTTP ${response.status}`)
      .split(apiKey)
      .join("[redacted]")
      .slice(0, 500);
    console.error(`Ollama Cloud request failed for model ${model}: ${safeDetail}`);
    throw new ChatServiceError(
      `Ollama Cloud request failed (${response.status}). Check the Ollama API key and model access.`,
      502,
    );
  }

  const message =
    typeof payload === "object" && payload !== null && "message" in payload
      ? payload.message
      : undefined;
  const content =
    typeof message === "object" && message !== null && "content" in message
      ? message.content
      : undefined;
  const answer = typeof content === "string" ? content.trim() : "";
  if (!answer) {
    throw new ChatServiceError("Ollama Cloud returned no text response.", 502);
  }
  return answer;
}

async function callOpenRouter(
  apiKey: string,
  model: string,
  system: string,
  messages: ProviderMessage[],
  fetchImpl: typeof fetch,
): Promise<string> {
  let response: Response;
  try {
    response = await fetchImpl(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: system }, ...messages],
          stream: false,
          max_tokens: 1200,
        }),
        signal: AbortSignal.timeout(60_000),
      },
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network error";
    console.error(
      `OpenRouter request failed for model ${model}: ${detail
        .split(apiKey)
        .join("[redacted]")
        .slice(0, 500)}`,
    );
    throw new ChatServiceError(
      `OpenRouter request failed. Check OPENROUTER_API_KEY and the configured model (${model}).`,
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ChatServiceError("OpenRouter returned an invalid response.", 502);
  }

  if (!response.ok) {
    const detail = getProviderError(payload);
    const safeDetail = (detail || `HTTP ${response.status}`)
      .split(apiKey)
      .join("[redacted]")
      .slice(0, 500);
    console.error(`OpenRouter request failed for model ${model}: ${safeDetail}`);
    throw new ChatServiceError(
      `OpenRouter request failed (${response.status}). Check the API key, credits, and model access.`,
      502,
    );
  }

  const choices =
    typeof payload === "object" && payload !== null && "choices" in payload
      ? payload.choices
      : undefined;
  const firstChoice = Array.isArray(choices) ? choices[0] : undefined;
  const message =
    typeof firstChoice === "object" && firstChoice !== null && "message" in firstChoice
      ? firstChoice.message
      : undefined;
  const content =
    typeof message === "object" && message !== null && "content" in message
      ? message.content
      : undefined;
  const answer = typeof content === "string" ? content.trim() : "";
  if (!answer) {
    throw new ChatServiceError("OpenRouter returned no text response.", 502);
  }
  return answer;
}

async function callPuter(
  configuration: ModelConfiguration,
  system: string,
  messages: ProviderMessage[],
  model: string,
  puterChat?: (input: PuterChatInput) => Promise<string>,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  try {
    const request: PuterChatInput = {
      authToken: configuration.puterAuthToken,
      model,
      system,
      messages,
    };
    if (puterChat) {
      const answer = (await puterChat(request)).trim();
      if (!answer) throw new ChatServiceError("Puter returned an empty answer.", 502);
      return answer;
    }

    const response = await fetchImpl(
      "https://api.puter.com/puterai/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${configuration.puterAuthToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: 1200,
          messages: [{ role: "system", content: system }, ...messages],
        }),
        signal: AbortSignal.timeout(60_000),
      },
    );

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error("Puter returned an invalid response.");
    }

    if (!response.ok) {
      const detail = getProviderError(payload);
      throw new Error(
        `Puter returned HTTP ${response.status}${detail ? `: ${detail}` : "."}`,
      );
    }

    const choices =
      typeof payload === "object" && payload !== null && "choices" in payload
        ? payload.choices
        : undefined;
    const firstChoice = Array.isArray(choices) ? choices[0] : undefined;
    const message =
      typeof firstChoice === "object" && firstChoice !== null && "message" in firstChoice
        ? firstChoice.message
        : undefined;
    const content =
      typeof message === "object" && message !== null && "content" in message
        ? message.content
        : undefined;
    const answer = typeof content === "string" ? content.trim() : "";
    if (!answer) throw new ChatServiceError("Puter returned an empty answer.", 502);
    return answer;
  } catch (error) {
    if (error instanceof ChatServiceError) throw error;
    const detail =
      error instanceof Error ? error.message : "Unknown Puter SDK error";
    const safeDetail = detail
      .split(configuration.puterAuthToken)
      .join("[redacted]")
      .slice(0, 500);
    console.error(`Puter request failed for model ${model}: ${safeDetail}`);
    throw new ChatServiceError(
      `Puter request failed. Check PUTER_AUTH_TOKEN and the configured model (${model}).`,
      502,
    );
  }
}

export async function generateChatReply(
  input: ChatRequest,
  dependencies: ServiceDependencies = {},
): Promise<ChatResponse> {
  const projectId = typeof input?.projectId === "string" ? input.projectId.trim() : "";
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  if (!projectId) throw new ChatServiceError("A project ID is required.", 400);
  if (!prompt) throw new ChatServiceError("A message is required.", 400);
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new ChatServiceError(
      `Messages must be ${MAX_PROMPT_LENGTH} characters or fewer.`,
      413,
    );
  }

  const mode = input.mode ?? "further";
  if (mode !== "further" && mode !== "gemini" && mode !== "glm" && mode !== "muse") {
    throw new ChatServiceError("The selected model mode is not supported.", 400);
  }

  const env = dependencies.env ?? process.env;
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const history = normalizeHistory(input.history);
  const messages = [...history, { role: "user" as const, content: prompt }];

  if (mode === "gemini") {
    const apiKey = env.GOOGLE_API_KEY?.trim();
    if (!apiKey) {
      throw new ChatServiceError(
        "Configure GOOGLE_API_KEY in the server environment to use Gemini.",
        503,
      );
    }

    const model = env.GOOGLE_GEMINI_MODEL?.trim() || "gemini-3.8-flash";
    const answer = await callGoogleGemini(
      apiKey,
      model,
      "You are Gemini. Answer the user's request clearly and directly.",
      messages,
      fetchImpl,
    );
    return {
      answer,
      projectId,
      orchestrator: "Gemini",
      contributors: ["Gemini"],
    };
  }

  if (mode === "glm") {
    const apiKey = env.OLLAMA_API_KEY?.trim();
    if (!apiKey) {
      throw new ChatServiceError(
        "Configure OLLAMA_API_KEY in the server environment to use GLM 5.3 Flash.",
        503,
      );
    }

    const model = env.OLLAMA_GLM_MODEL?.trim() || "glm-5.3-flash:cloud";
    const answer = await callOllamaCloud(
      apiKey,
      model,
      messages,
      fetchImpl,
    );
    return {
      answer,
      projectId,
      orchestrator: "GLM 5.3 Flash",
      contributors: ["GLM 5.3 Flash"],
    };
  }

  if (mode === "muse") {
    const apiKey = env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      throw new ChatServiceError(
        "Configure OPENROUTER_API_KEY in the server environment to use Muse Ember 1.1.",
        503,
      );
    }

    const model =
      env.OPENROUTER_MUSE_MODEL?.trim() || "meta/muse-ember-1.1:free";
    const answer = await callOpenRouter(
      apiKey,
      model,
      "You are Muse Ember 1.1. Answer the user's request clearly and directly.",
      messages,
      fetchImpl,
    );
    return {
      answer,
      projectId,
      orchestrator: "Muse Ember 1.1",
      contributors: ["Muse Ember 1.1"],
    };
  }

  const configuration = readConfiguration(env);

  const [claudeAnswer, geminiAnswer] = await Promise.all([
    callPuter(
      configuration,
      "You are Claude Fable 5.2, one contributor to the Further collaboration. Answer the user's request clearly and independently. Do not refer to another model.",
      messages,
      configuration.puterClaudeModel,
      dependencies.puterChat,
      fetchImpl,
    ),
    callPuter(
      configuration,
      "You are Gemini, one contributor to the Further collaboration. Answer the user's request clearly and independently. Do not refer to another model.",
      messages,
      configuration.puterGeminiModel,
      dependencies.puterChat,
      fetchImpl,
    ),
  ]);

  const synthesisSystem =
    "You are Further, the coordination layer that connects Claude Fable 5.2 and Gemini. Produce one useful answer by combining their best points, resolving contradictions, and removing repetition. Do not claim to be a separate foundation model or reveal hidden reasoning.";
  const synthesisPrompt = [
    `User request:\n${prompt}`,
    `Claude Fable 5.2 response:\n${claudeAnswer}`,
    `Gemini response:\n${geminiAnswer}`,
    "Write one cohesive final answer for the user.",
  ].join("\n\n");
  const synthesisMessages: ProviderMessage[] = [
    { role: "user", content: synthesisPrompt },
  ];

  const answer = await callPuter(
    configuration,
    synthesisSystem,
    synthesisMessages,
    configuration.furtherModel,
    dependencies.puterChat,
    fetchImpl,
  );

  return {
    answer,
    projectId,
    orchestrator: "Further",
    contributors: ["Claude Fable 5.2", "Gemini"],
  };
}
