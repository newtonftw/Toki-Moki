export type ProjectColor = "violet" | "blue" | "pink";
export type ModelMode = "further" | "gemini";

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
