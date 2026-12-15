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
  | "openrouter-glm"
  | "toki-moki-sticky";

export const MODEL_OPTIONS: Record<
  ModelMode,
  { label: string; description: string }
> = {
  decider: {
    label: "Perplexity Decider Flash V1.3",
    description:
      "Returns structured request type, best next step, and urgency analysis; it does not generate conversational answers.",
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
    label: "Muse Ember 1.1",
    description:
      "Uses Muse Ember 1.1 through the configured AI service.",
  },
  nemotron: {
    label: "Nemotron 3.5 Lightning",
    description:
      "Uses NVIDIA Nemotron 3.5 Lightning through the configured AI service.",
  },
  "nemotron-super-vl": {
    label: "Nemotron 3.5 Super VL",
    description:
      "Uses NVIDIA Nemotron 3.5 Super VL through the configured AI service.",
  },
  "gemma-26b": {
    label: "Gemma 4 26B A4B",
    description:
      "Uses Google Gemma 4 26B A4B through the configured AI service.",
  },
  "gemma-31b": {
    label: "Gemma 4 31B",
    description:
      "Uses Google Gemma 4 31B through the configured AI service.",
  },
  "toolcall-fast": {
    label: "Toolcall Fast · ScaleDown",
    description:
      "Uses ScaleDown Toolcall Fast through the configured AI service.",
  },
  "openrouter-glm": {
    label: "GLM 5.3",
    description:
      "Uses GLM 5.3 through the configured AI service.",
  },
  "toki-moki-sticky": {
    label: "Toki Moki Sticky",
    description:
      "A compact 1.7B-parameter text model with a 300K-token context, post-trained for agents, tool calling, and structured outputs. It reasons before it answers.",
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
