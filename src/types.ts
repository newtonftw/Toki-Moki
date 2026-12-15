export type ProjectColor = "violet" | "blue" | "pink";
export type ModelMode =
  | "decider"
  | "further"
  | "gemini"
  | "glm"
  | "muse"
  | "nemotron"
  | "nemotron-super-vl"
  | "gemma-26b"
  | "gemma-31b"
  | "toolcall-fast"
  | "openrouter-glm";

export const MODEL_OPTIONS: Record<
  ModelMode,
  { label: string; description: string }
> = {
  decider: {
    label: "Perplexity Decider Flash V1.3 · OpenRouter",
    description:
      "Returns structured request type, best next step, and urgency analysis; it does not generate conversational answers. Set OPENROUTER_API_KEY on the server.",
  },
  further: {
    label: "Claude Fable 5.2 + Gemini · Further",
    description:
      "Further connects Claude and Gemini so they can work together. Set PUTER_AUTH_TOKEN on the server.",
  },
  gemini: {
    label: "Gemini · Google API",
    description:
      "Uses Gemini through Google's official API. Set GOOGLE_API_KEY on the server.",
  },
  glm: {
    label: "GLM 5.3 Flash · Ollama Cloud",
    description:
      "Uses GLM 5.3 Flash through Ollama Cloud. Set OLLAMA_API_KEY on the server.",
  },
  muse: {
    label: "Muse Ember 1.1 · OpenRouter",
    description:
      "Uses Muse Ember 1.1 through OpenRouter. Set OPENROUTER_API_KEY on the server.",
  },
  nemotron: {
    label: "Nemotron 3.5 Lightning · OpenRouter",
    description:
      "Uses NVIDIA Nemotron 3.5 Lightning through OpenRouter Chat Completions. Set OPENROUTER_API_KEY on the server.",
  },
  "nemotron-super-vl": {
    label: "Nemotron 3.5 Super VL · OpenRouter",
    description:
      "Uses NVIDIA Nemotron 3.5 Super VL through OpenRouter Chat Completions. Set OPENROUTER_API_KEY on the server.",
  },
  "gemma-26b": {
    label: "Gemma 4 26B A4B · OpenRouter",
    description:
      "Uses Google Gemma 4 26B A4B through OpenRouter Chat Completions. Set OPENROUTER_API_KEY on the server.",
  },
  "gemma-31b": {
    label: "Gemma 4 31B · OpenRouter",
    description:
      "Uses Google Gemma 4 31B through OpenRouter Chat Completions. Set OPENROUTER_API_KEY on the server.",
  },
  "toolcall-fast": {
    label: "Toolcall Fast · ScaleDown",
    description:
      "Uses ScaleDown Toolcall Fast through OpenRouter. Set OPENROUTER_API_KEY on the server.",
  },
  "openrouter-glm": {
    label: "GLM 5.3 · OpenRouter",
    description:
      "Uses GLM 5.3 through OpenRouter Chat Completions. Set OPENROUTER_API_KEY on the server.",
  },
};

const MODEL_MODE_SET: ReadonlySet<string> = new Set(Object.keys(MODEL_OPTIONS));

export function isModelMode(value: string): value is ModelMode {
  return MODEL_MODE_SET.has(value);
}

export interface Project {
  id: string;
  name: string;
  color: ProjectColor;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  assistantMode?: ModelMode;
}
