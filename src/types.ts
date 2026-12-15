export type ProjectColor = "violet" | "blue" | "pink";
export type ModelMode = "decider" | "further" | "gemini" | "glm" | "muse" | "nemotron";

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
