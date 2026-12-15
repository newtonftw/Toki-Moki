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
  contributors: ["Claude Fable 5.2", "Gemini"];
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

function getPuterError(payload: unknown): string | undefined {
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
      const detail = getPuterError(payload);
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

  const configuration = readConfiguration(dependencies.env ?? process.env);
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const history = normalizeHistory(input.history);
  const messages = [...history, { role: "user" as const, content: prompt }];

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
