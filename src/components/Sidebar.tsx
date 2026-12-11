import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  LayoutDashboard,
  MessageSquare,
  Scale,
  Users2,
  GitBranch,
  FolderKanban,
  KeyRound,
  Gauge,
  UserCheck,
  Settings,
  ChevronDown,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { NavSection, WorkspaceType } from "../types/workspace";
import { workspaceBadgeClasses } from "../utils/format";
import TokiOrb from "./TokiOrb";

const TEAM_NAV_ITEMS: ReadonlyArray<{
  key: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "usage", label: "Usage", icon: Gauge },
  { key: "members", label: "Team Members", icon: UserCheck },
  { key: "settings", label: "Settings", icon: Settings },
];

const NAV_ITEMS: ReadonlyArray<{
  key: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "chat", label: "Chat", icon: MessageSquare },
  { key: "council", label: "AI Council", icon: Scale },
  { key: "teams", label: "AI Teams", icon: Users2 },
  { key: "tasks", label: "Multi-AI Tasks", icon: GitBranch },
  { key: "projects", label: "Shared Canvas", icon: FolderKanban },
  { key: "connections", label: "Models & API", icon: KeyRound },
  { key: "usage", label: "Usage & Limits", icon: Gauge },
  { key: "members", label: "Team Members", icon: UserCheck },
  { key: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const {
    activeNav,
    setActiveNav,
    workspaces,
    activeWorkspace,
    switchWorkspace,
    createWorkspace,
  } = useWorkspace();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [newWsOpen, setNewWsOpen] = useState(false);
  const [wsName, setWsName] = useState("");
  const [wsType, setWsType] = useState<WorkspaceType>("client");
  const [orgName, setOrgName] = useState("");

  function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!wsName.trim()) return;
    createWorkspace(wsName.trim(), wsType, orgName.trim() || undefined);
    setWsName("");
    setOrgName("");
    setNewWsOpen(false);
    setSwitcherOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-4">
        {/* Brand header */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => {
              setActiveNav("dashboard");
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left"
          >
            <TokiOrb size="sm" />
            <div>
              <p className="font-display text-[17px] font-extrabold leading-tight tracking-[-0.4px] text-[#20182d]">
                Toki Moki
              </p>
              <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                Multi-AI Workspace
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex size-8 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#534b60] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 rounded-[18px] border border-[#e2dbee] bg-[#eee7fb]/75 px-3.5 py-3 text-left transition-colors hover:bg-[#eee7fb]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[1.1px] ${workspaceBadgeClasses(
                    activeWorkspace.type,
                  )}`}
                >
                  {activeWorkspace.badgeLabel}
                </span>
                <span className="text-[11px] font-medium text-[#534b60]">
                  {activeWorkspace.planName}
                </span>
              </div>
              <p className="mt-1 truncate text-[14px] font-bold text-[#20182d]">
                {activeWorkspace.name}
              </p>
              {activeWorkspace.organisationName && (
                <p className="truncate text-[11px] text-[#534b60]">
                  {activeWorkspace.organisationName}
                </p>
              )}
            </div>
            <ChevronDown
              className={`size-4 shrink-0 text-[#5c32a6] transition-transform ${
                switcherOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence>
            {switcherOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute left-0 right-0 z-40 mt-2 rounded-[20px] border border-[#e2dbee] bg-white/95 p-2 shadow-[0_20px_44px_-12px_rgba(32,24,45,0.24)] backdrop-blur-xl"
              >
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[1.4px] text-[#534b60]">
                  Switch Isolated Scope
                </p>
                <div className="mt-1 flex flex-col gap-1">
                  {workspaces.map((ws) => {
                    const isCurrent = ws.id === activeWorkspace.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          switchWorkspace(ws.id);
                          setSwitcherOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-[14px] px-2.5 py-2 text-left transition-colors ${
                          isCurrent
                            ? "bg-[#eee7fb] text-[#5c32a6]"
                            : "hover:bg-[#f9f8fc] text-[#20182d]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold">{ws.name}</p>
                          <p className="truncate text-[11px] text-[#534b60]">
                            {ws.platformCreditsRemaining}/{ws.platformCreditsTotal} credits
                          </p>
                        </div>
                        <span
                          className={`ml-2 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.9px] ${workspaceBadgeClasses(
                            ws.type,
                          )}`}
                        >
                          {ws.badgeLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="my-2 h-px bg-[#e2dbee]" />
                <button
                  type="button"
                  onClick={() => setNewWsOpen(true)}
                  className="flex w-full items-center gap-2 rounded-[14px] px-2.5 py-2 text-[12px] font-bold text-[#5c32a6] transition-colors hover:bg-[#eee7fb]/60"
                >
                  <Plus className="size-3.5" />
                  Create Workspace
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation links: strictly 4 items for Team workspace; full nav for Personal & Client */}
        <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
          {(activeWorkspace.type === "team" ? TEAM_NAV_ITEMS : NAV_ITEMS).map((item) => {
            const Icon = item.icon;
            const isSelected = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveNav(item.key);
                  onCloseMobile();
                }}
                aria-current={isSelected ? "page" : undefined}
                className={`relative flex w-full items-center gap-3 rounded-[100px] px-3.5 py-2.5 text-left text-[14px] transition-colors ${
                  isSelected
                    ? "font-bold text-[#5c32a6]"
                    : "font-medium text-[#534b60] hover:bg-[#eee7fb]/60 hover:text-[#20182d]"
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="sidebar-nav-pill"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[100px] bg-[#eee7fb]"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon className="relative z-10 size-4 shrink-0" />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom workspace isolation callout */}
      <div className="rounded-[20px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-3.5">
        <div className="flex items-center gap-2 text-[#5c32a6]">
          <ShieldCheck className="size-4 shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-[1.3px]">
            Strict Scope Isolation
          </span>
        </div>
        <p className="mt-1.5 text-[12px] leading-[17px] text-[#534b60]">
          Conversations, API keys, credits & audit logs stay scoped to{" "}
          <span className="font-semibold text-[#20182d]">{activeWorkspace.name}</span>.
        </p>
      </div>

      {/* Create Workspace Modal */}
      <AnimatePresence>
        {newWsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setNewWsOpen(false)}
          >
            <motion.form
              onSubmit={handleCreateWorkspace}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] rounded-[24px] border border-white/20 bg-[#080810]/90 p-5 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#c084fc]">
                    New Workspace
                  </p>
                  <h3 className="text-[18px] font-bold">Create isolated environment</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNewWsOpen(false)}
                  className="flex size-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 hover:bg-white/15"
                >
                  ✕
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <div>
                  <label className="text-[12px] font-medium text-white/75">Workspace Name</label>
                  <input
                    type="text"
                    required
                    value={wsName}
                    onChange={(e) => setWsName(e.target.value)}
                    placeholder="e.g. Client C Advisory"
                    className="mt-1 w-full rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-[14px] text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-white/75">Scope Type</label>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    {(["personal", "team", "client"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setWsType(t)}
                        className={`rounded-full border px-3 py-2 text-[12px] font-bold capitalize transition-colors ${
                          wsType === t
                            ? "border-[#c084fc] bg-[#5c32a6] text-white"
                            : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {wsType !== "personal" && (
                  <div>
                    <label className="text-[12px] font-medium text-white/75">
                      Organisation / Client Name
                    </label>
                    <input
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Studio North"
                      className="mt-1 w-full rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-[14px] text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewWsOpen(false)}
                  className="rounded-full border border-white/15 px-4 py-2 text-[13px] font-medium text-white/80 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-white px-5 py-2 text-[13px] font-bold text-[#20182d] hover:opacity-90"
                >
                  Create Workspace
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-[272px] lg:shrink-0 lg:border-r lg:border-[#e2dbee] site-nav-bg bg-white/85 backdrop-blur-md">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={onCloseMobile} />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="relative z-10 h-full w-[280px] overflow-y-auto border-r border-[#e2dbee] bg-[#f9f8fc] shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
