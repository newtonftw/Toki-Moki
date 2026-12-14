export type ChatRole = "user" | "assistant";

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  projectId: string;
  prompt: string;
  history?: ChatTurn[];
}

export interface ChatResponse {
  answer: string;
  projectId: string;
  orchestrator: "Further";
  contributors: ["Claude Fable 5.2", "ChatGPT Luma"];
}

type Provider = "anthropic" | "openai";
type Environment = Record<string, string | undefined>;

interface ModelConfiguration {
  anthropicApiKey: string;
  anthropicModel: string;
  openAiApiKey: string;
  openAiModel: string;
  furtherProvider: Provider;
  furtherModel: string;
}

interface ServiceDependencies {
  env?: Environment;
  fetchImpl?: typeof fetch;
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
const PROVIDER_TIMEOUT_MS = 60_000;

function readConfiguration(env: Environment): ModelConfiguration {
  const furtherProviderValue = (env.FURTHER_PROVIDER || "openai").toLowerCase();
  if (furtherProviderValue !== "openai" && furtherProviderValue !== "anthropic") {
    throw new ChatServiceError(
      "FURTHER_PROVIDER must be either 'openai' or 'anthropic'.",
      503,
    );
  }

  const missing: string[] = [];
  if (!env.ANTHROPIC_API_KEY?.trim()) missing.push("ANTHROPIC_API_KEY");
  if (!env.ANTHROPIC_MODEL?.trim()) missing.push("ANTHROPIC_MODEL");
  if (!env.OPENAI_API_KEY?.trim()) missing.push("OPENAI_API_KEY");
  if (!env.OPENAI_MODEL?.trim()) missing.push("OPENAI_MODEL");
  if (missing.length > 0) {
    throw new ChatServiceError(
      `Configure these server environment values before chatting: ${missing.join(", ")}.`,
      503,
    );
  }

  const furtherProvider = furtherProviderValue as Provider;
  const furtherModel =
    env.FURTHER_MODEL?.trim() ||
    (furtherProvider === "openai" ? env.OPENAI_MODEL : env.ANTHROPIC_MODEL);

  return {
    anthropicApiKey: env.ANTHROPIC_API_KEY!.trim(),
    anthropicModel: env.ANTHROPIC_MODEL!.trim(),
    openAiApiKey: env.OPENAI_API_KEY!.trim(),
    openAiModel: env.OPENAI_MODEL!.trim(),
    furtherProvider,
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

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  providerName: string,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new ChatServiceError(`${providerName} timed out. Please try again.`, 504);
    }
    throw new ChatServiceError(`Could not connect to ${providerName}.`, 502);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ChatServiceError(`${providerName} returned an invalid response.`, 502);
  }

  if (!response.ok) {
    const detail = getProviderError(payload);
    throw new ChatServiceError(
      `${providerName} request failed (${response.status})${detail ? `: ${detail}` : "."}`,
      502,
    );
  }
  return payload;
}

async function callAnthropic(
  configuration: ModelConfiguration,
  system: string,
  messages: ProviderMessage[],
  model = configuration.anthropicModel,
  fetchImpl: typeof fetch,
): Promise<string> {
  const payload = await postJson(
    "https://api.anthropic.com/v1/messages",
    {
      "content-type": "application/json",
      "x-api-key": configuration.anthropicApiKey,
      "anthropic-version": "2023-06-01",
    },
    {
      model,
      max_tokens: 1200,
      system,
      messages,
    },
    "Anthropic",
    fetchImpl,
  );

  if (typeof payload !== "object" || payload === null || !("content" in payload)) {
    throw new ChatServiceError("Anthropic returned no message content.", 502);
  }
  const content = payload.content;
  if (!Array.isArray(content)) {
    throw new ChatServiceError("Anthropic returned no message content.", 502);
  }
  const answer = content
    .filter(
      (block): block is { type: "text"; text: string } =>
        typeof block === "object" &&
        block !== null &&
        "type" in block &&
        block.type === "text" &&
        "text" in block &&
        typeof block.text === "string",
    )
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!answer) throw new ChatServiceError("Anthropic returned an empty answer.", 502);
  return answer;
}

async function callOpenAi(
  configuration: ModelConfiguration,
  system: string,
  messages: ProviderMessage[],
  model = configuration.openAiModel,
  fetchImpl: typeof fetch,
): Promise<string> {
  const payload = await postJson(
    "https://api.openai.com/v1/chat/completions",
    {
      authorization: `Bearer ${configuration.openAiApiKey}`,
      "content-type": "application/json",
    },
    {
      model,
      max_tokens: 1200,
      messages: [{ role: "system", content: system }, ...messages],
    },
    "OpenAI",
    fetchImpl,
  );

  if (typeof payload !== "object" || payload === null || !("choices" in payload)) {
    throw new ChatServiceError("OpenAI returned no message content.", 502);
  }
  const choices = payload.choices;
  const firstChoice = Array.isArray(choices) ? choices[0] : undefined;
  if (
    typeof firstChoice !== "object" ||
    firstChoice === null ||
    !("message" in firstChoice) ||
    typeof firstChoice.message !== "object" ||
    firstChoice.message === null ||
    !("content" in firstChoice.message) ||
    typeof firstChoice.message.content !== "string"
  ) {
    throw new ChatServiceError("OpenAI returned no message content.", 502);
  }
  const answer = firstChoice.message.content.trim();
  if (!answer) throw new ChatServiceError("OpenAI returned an empty answer.", 502);
  return answer;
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

  const configuration = readConfiguration(dependencies.env ?? process.env);
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const history = normalizeHistory(input.history);
  const messages = [...history, { role: "user" as const, content: prompt }];

  const [claudeAnswer, chatGptAnswer] = await Promise.all([
    callAnthropic(
      configuration,
      "You are Claude Fable 5.2, one contributor to the Further collaboration. Answer the user's request clearly and independently. Do not refer to another model.",
      messages,
      undefined,
      fetchImpl,
    ),
    callOpenAi(
      configuration,
      "You are ChatGPT Luma, one contributor to the Further collaboration. Answer the user's request clearly and independently. Do not refer to another model.",
      messages,
      undefined,
      fetchImpl,
    ),
  ]);

  const synthesisSystem =
    "You are Further, the coordination layer that connects Claude Fable 5.2 and ChatGPT Luma. Produce one useful answer by combining their best points, resolving contradictions, and removing repetition. Do not claim to be a separate foundation model or reveal hidden reasoning.";
  const synthesisPrompt = [
    `User request:\n${prompt}`,
    `Claude Fable 5.2 response:\n${claudeAnswer}`,
    `ChatGPT Luma response:\n${chatGptAnswer}`,
    "Write one cohesive final answer for the user.",
  ].join("\n\n");
  const synthesisMessages: ProviderMessage[] = [
    { role: "user", content: synthesisPrompt },
  ];

  const answer =
    configuration.furtherProvider === "anthropic"
      ? await callAnthropic(
          configuration,
          synthesisSystem,
          synthesisMessages,
          configuration.furtherModel,
          fetchImpl,
        )
      : await callOpenAi(
          configuration,
          synthesisSystem,
          synthesisMessages,
          configuration.furtherModel,
          fetchImpl,
        );

  return {
    answer,
    projectId,
    orchestrator: "Further",
    contributors: ["Claude Fable 5.2", "ChatGPT Luma"],
  };
}
