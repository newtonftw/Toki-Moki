import { useState } from "react";
import { MotionConfig } from "motion/react";
import InteractiveBackground from "./components/InteractiveBackground";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import FallbackConsentModal from "./components/FallbackConsentModal";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import DashboardView from "./views/DashboardView";
import ChatView from "./views/ChatView";
import CouncilView from "./views/CouncilView";
import TeamsView from "./views/TeamsView";
import TasksView from "./views/TasksView";
import ProjectsView from "./views/ProjectsView";
import ConnectionsView from "./views/ConnectionsView";
import UsageLimitsView from "./views/UsageLimitsView";
import TeamMembersView from "./views/TeamMembersView";
import SettingsView from "./views/SettingsView";

function WorkspaceShell() {
  const { activeNav, activeWorkspace } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isTeamCanvas = activeWorkspace.type === "team" && activeNav === "dashboard";

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#f9f8fc]">
      <InteractiveBackground />

      <div className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main
            className={
              isTeamCanvas
                ? "flex w-full flex-1 flex-col overflow-hidden p-0"
                : "mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
            }
          >
            {activeNav === "dashboard" && <DashboardView />}
            {activeNav === "chat" && <ChatView />}
            {activeNav === "council" && <CouncilView />}
            {activeNav === "teams" && <TeamsView />}
            {activeNav === "tasks" && <TasksView />}
            {activeNav === "projects" && <ProjectsView />}
            {activeNav === "connections" && <ConnectionsView />}
            {activeNav === "usage" && <UsageLimitsView />}
            {activeNav === "members" && <TeamMembersView />}
            {activeNav === "settings" && <SettingsView />}
          </main>
        </div>
      </div>

      <FallbackConsentModal />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </MotionConfig>
  );
}
