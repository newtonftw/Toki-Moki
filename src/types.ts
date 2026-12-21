export type ProjectColor = "violet" | "blue" | "pink";
export type ThemeMode = "light" | "dark";
export type ModelMode =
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
  | "toki-moki-sticky"
  | "model-trio";

export const MODEL_OPTIONS: Record<
  ModelMode,
  {
    label: string;
    description: string;
    color: { background: string; foreground: string; border: string };
  }
> = {
  further: {
    label: "Claude Fable 5.2 + Gemini · Further",
    description:
      "Further connects Claude and Gemini so they can work together. Set PUTER_AUTH_TOKEN on the server.",
    color: { background: "#f5f1fa", foreground: "#68419f", border: "#e5daef" },
  },
  gemini: {
    label: "Gemini · Google API",
    description:
      "Uses Gemini through Google's official API. Set GOOGLE_API_KEY on the server.",
    color: { background: "#e8f1ff", foreground: "#4e7ec7", border: "#d7e6fb" },
  },
  glm: {
    label: "GLM 5.3 Flash · Ollama Cloud",
    description:
      "Uses GLM 5.3 Flash through Ollama Cloud. Set OLLAMA_API_KEY on the server.",
    color: { background: "#e4f4f1", foreground: "#45857c", border: "#cce8e2" },
  },
  muse: {
    label: "Muse Ember 1.1",
    description:
      "Uses Muse Ember 1.1 through the configured AI service.",
    color: { background: "#fce8f3", foreground: "#c35b91", border: "#f2d4e4" },
  },
  nemotron: {
    label: "Nemotron 3.5 Lightning",
    description:
      "Uses NVIDIA Nemotron 3.5 Lightning through the configured AI service.",
    color: { background: "#ecebff", foreground: "#6259ad", border: "#d9d7f4" },
  },
  "nemotron-super-vl": {
    label: "Nemotron 3.5 Super VL",
    description:
      "Uses NVIDIA Nemotron 3.5 Super VL through the configured AI service.",
    color: { background: "#e7f4f8", foreground: "#447f94", border: "#d1e8ee" },
  },
  "gemma-26b": {
    label: "Gemma 4 26B A4B",
    description:
      "Uses Google Gemma 4 26B A4B through the configured AI service.",
    color: { background: "#eaf3e7", foreground: "#62844e", border: "#d7e8d1" },
  },
  "gemma-31b": {
    label: "Gemma 4 31B",
    description:
      "Uses Google Gemma 4 31B through the configured AI service.",
    color: { background: "#f2f4df", foreground: "#828c38", border: "#e3e7c3" },
  },
  "toolcall-fast": {
    label: "Toolcall Fast · ScaleDown",
    description:
      "Uses ScaleDown Toolcall Fast through the configured AI service.",
    color: { background: "#fff0e8", foreground: "#ae6843", border: "#f2d8ca" },
  },
  "openrouter-glm": {
    label: "GLM 5.3",
    description:
      "Uses GLM 5.3 through the configured AI service.",
    color: { background: "#fdebec", foreground: "#aa5a65", border: "#f3d4d7" },
  },
  "toki-moki-sticky": {
    label: "Toki Moki Sticky",
    description:
      "A compact 1.7B-parameter text model with a 300K-token context, post-trained for agents, tool calling, and structured outputs. It reasons before it answers.",
    color: { background: "#fff5d9", foreground: "#9a7a26", border: "#f1e4b7" },
  },
  "model-trio": {
    label: "Model Trio · Nemotron + Gemma + GLM",
    description:
      "Nemotron Super VL, Gemma 4 26B, and GLM 5.3 answer in parallel; Nemotron Super VL then synthesizes one final response. Requires OPENROUTER_API_KEY.",
    color: { background: "#eeeaf8", foreground: "#65548d", border: "#ddd5ed" },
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
