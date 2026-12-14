import { useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import type { ChatMessage, Project, ProjectColor } from "./types";

const INITIAL_PROJECTS: Project[] = [
  { id: "project-launch", name: "Toki Moki launch", color: "violet" },
  { id: "project-redesign", name: "Website redesign", color: "blue" },
  { id: "project-research", name: "Model research", color: "pink" },
];

function createReply(prompt: string, projectName: string) {
  const topic = prompt.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");

  return `Let's work through ${topic} for ${projectName}.\n\nA good place to start is to define the outcome you want, then break it into a few small steps. I can help shape the plan, explore options, or turn the direction you choose into a first draft.\n\nWhat would you like to tackle first?`;
}

export default function App() {
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState(INITIAL_PROJECTS[0].id);
  const [messagesByProject, setMessagesByProject] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [chatSession, setChatSession] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const activeProject =
    projects.find((project) => project.id === activeProjectId) ?? projects[0];
  const messages = messagesByProject[activeProject.id] ?? [];

  function startNewChat() {
    setMessagesByProject((current) => ({
      ...current,
      [activeProject.id]: [],
    }));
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

  function sendMessage(text: string) {
    const userMessage: ChatMessage = {
      id: `message-${Date.now()}`,
      role: "user",
      content: text,
    };
    const assistantMessage: ChatMessage = {
      id: `reply-${Date.now()}`,
      role: "assistant",
      content: createReply(text, activeProject.name),
    };

    setMessagesByProject((current) => ({
      ...current,
      [activeProject.id]: [
        ...(current[activeProject.id] ?? []),
        userMessage,
        assistantMessage,
      ],
    }));
  }

  return (
    <div className="flex h-dvh min-h-[560px] overflow-hidden bg-[#f9f8fc] text-[#20182d]">
      <Sidebar
        projects={projects}
        activeProjectId={activeProject.id}
        mobileOpen={mobileSidebarOpen}
        onSelectProject={selectProject}
        onCreateProject={createProject}
        onNewChat={startNewChat}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <ChatView
        key={`${activeProject.id}-${chatSession}`}
        project={activeProject}
        messages={messages}
        onSend={sendMessage}
        onOpenSidebar={() => setMobileSidebarOpen(true)}
        onNewChat={startNewChat}
      />
    </div>
  );
}
