import { useLayoutEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import type {
  ChatMessage,
  ModelMode,
  Project,
  ProjectColor,
  ThemeMode,
} from "./types";

const THEME_STORAGE_KEY = "toki-moki-theme";

const INITIAL_PROJECTS: Project[] = [
  { id: "project-launch", name: "Toki Moki launch", color: "violet" },
  { id: "project-redesign", name: "Website redesign", color: "blue" },
  { id: "project-research", name: "Model research", color: "pink" },
];

export default function App() {
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState(INITIAL_PROJECTS[0].id);
  const [messagesByProject, setMessagesByProject] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [chatSession, setChatSession] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [enterToSend, setEnterToSend] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(() =>
    window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light",
  );
  const [modelMode, setModelMode] = useState<ModelMode>("nemotron");
  const [pendingByProject, setPendingByProject] = useState<Record<string, boolean>>({});
  const [runningModeByProject, setRunningModeByProject] = useState<
    Record<string, ModelMode | undefined>
  >({});
  const [errorsByProject, setErrorsByProject] = useState<Record<string, string>>({});

  const activeProject =
    projects.find((project) => project.id === activeProjectId) ?? projects[0];
  const messages = messagesByProject[activeProject.id] ?? [];
  const isSending = pendingByProject[activeProject.id] ?? false;
  const errorMessage = errorsByProject[activeProject.id] ?? null;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  function startNewChat() {
    setMessagesByProject((current) => ({
      ...current,
      [activeProject.id]: [],
    }));
    setErrorsByProject((current) => ({ ...current, [activeProject.id]: "" }));
    setChatSession((current) => current + 1);
    setMobileSidebarOpen(false);
  }

  function createProject(name: string) {
    const colors: ProjectColor[] = ["violet", "blue", "pink"];
    const project: Project = {
      id: `project-${Date.now()}`,
      name,
      color: colors[projects.length % colors.length],
    };
    setProjects((current) => [project, ...current]);
    setActiveProjectId(project.id);
    setChatSession((current) => current + 1);
    setMobileSidebarOpen(false);
  }

  function selectProject(projectId: string) {
    setActiveProjectId(projectId);
    setChatSession((current) => current + 1);
    setMobileSidebarOpen(false);
  }

  async function sendMessage(text: string) {
    const projectId = activeProject.id;
    const selectedModelMode = modelMode;
    if (pendingByProject[projectId]) return;

    const userMessage: ChatMessage = {
      id: `message-${Date.now()}`,
      role: "user",
      content: text,
    };
    const history = messagesByProject[projectId] ?? [];
    setMessagesByProject((current) => ({
      ...current,
      [projectId]: [...(current[projectId] ?? []), userMessage],
    }));
    setPendingByProject((current) => ({ ...current, [projectId]: true }));
    setRunningModeByProject((current) => ({
      ...current,
      [projectId]: selectedModelMode,
    }));
    setErrorsByProject((current) => ({ ...current, [projectId]: "" }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId,
          prompt: text,
          history,
          mode: selectedModelMode,
        }),
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error(
          `The chat service returned an unexpected response (HTTP ${response.status}). Check the deployment logs.`,
        );
      }
      const result = (await response.json()) as {
        answer?: unknown;
        error?: unknown;
      };

      if (!response.ok) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : `The chat request failed (${response.status}).`,
        );
      }
      if (typeof result.answer !== "string" || !result.answer.trim()) {
        throw new Error("The chat server returned an empty answer.");
      }

      const assistantMessage: ChatMessage = {
        id: `reply-${Date.now()}`,
        role: "assistant",
        content: result.answer,
        assistantMode: selectedModelMode,
      };
      setMessagesByProject((current) => ({
        ...current,
        [projectId]: [...(current[projectId] ?? []), assistantMessage],
      }));
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "Could not reach the chat service. Check the deployment status and logs."
          : error instanceof Error
            ? error.message
            : "The chat request could not be completed.";
      setErrorsByProject((current) => ({ ...current, [projectId]: message }));
    } finally {
      setPendingByProject((current) => ({ ...current, [projectId]: false }));
      setRunningModeByProject((current) => ({
        ...current,
        [projectId]: undefined,
      }));
    }
  }

  return (
    <div className="flex h-dvh min-h-[560px] overflow-hidden bg-[var(--app-bg)] text-[var(--text-primary)]">
      <Sidebar
        projects={projects}
        activeProjectId={activeProject.id}
        mobileOpen={mobileSidebarOpen}
        onSelectProject={selectProject}
        onCreateProject={createProject}
        onNewChat={startNewChat}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        enterToSend={enterToSend}
        onEnterToSendChange={setEnterToSend}
        showSuggestions={showSuggestions}
        onShowSuggestionsChange={setShowSuggestions}
        theme={theme}
        onThemeChange={setTheme}
        modelMode={modelMode}
        onModelModeChange={setModelMode}
      />
      <ChatView
        key={`${activeProject.id}-${chatSession}`}
        project={activeProject}
        messages={messages}
        onSend={sendMessage}
        onOpenSidebar={() => setMobileSidebarOpen(true)}
        onNewChat={startNewChat}
        enterToSend={enterToSend}
        showSuggestions={showSuggestions}
        modelMode={modelMode}
        runningModelMode={runningModeByProject[activeProject.id]}
        onModelModeChange={setModelMode}
        isSending={isSending}
        errorMessage={errorMessage}
      />
    </div>
  );
}
