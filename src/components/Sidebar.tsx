import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  FolderKanban,
  FolderPlus,
  MessageSquarePlus,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Moon,
  X,
} from "lucide-react";
import {
  isModelMode,
  MODEL_OPTIONS,
  type ModelMode,
  type Project,
  type ThemeMode,
} from "../types";
import TokiOrb from "./TokiOrb";

const PROJECT_COLOR_CLASSES = {
  violet: "bg-[#eee7fb] text-[#7448bc]",
  blue: "bg-[#e6f0ff] text-[#4e7ec7]",
  pink: "bg-[#fce8f3] text-[#c35b91]",
} as const;

interface SidebarProps {
  projects: Project[];
  activeProjectId: string;
  mobileOpen: boolean;
  enterToSend: boolean;
  showSuggestions: boolean;
  modelMode: ModelMode;
  theme: ThemeMode;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onNewChat: () => void;
  onCloseMobile: () => void;
  onEnterToSendChange: (enabled: boolean) => void;
  onShowSuggestionsChange: (enabled: boolean) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onModelModeChange: (mode: ModelMode) => void;
}

function SettingsToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-[12px] font-semibold text-[#40384b]">{label}</p>
        <p className="mt-0.5 text-[10px] leading-4 text-[#8a8095]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[#5c32a6]" : "bg-[#d8d1df]"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function SidebarContent({
  projects,
  activeProjectId,
  enterToSend,
  showSuggestions,
  modelMode,
  theme,
  onSelectProject,
  onCreateProject,
  onNewChat,
  onCloseMobile,
  onEnterToSendChange,
  onShowSuggestionsChange,
  onThemeChange,
  onModelModeChange,
}: Omit<SidebarProps, "mobileOpen">) {
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) return;
    onCreateProject(name);
    setProjectName("");
    setShowProjectForm(false);
  }

  return (
    <div className="flex h-full min-h-0 flex-col px-4 pb-4 pt-5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <TokiOrb size="sm" modelMode={modelMode} />
          <div>
            <p className="font-display text-[17px] font-extrabold leading-tight tracking-[-0.5px] text-[#20182d]">
              Toki Moki
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[1.4px] text-[#7955ad]">
              Your AI workspace
            </p>
            <p className="mt-0.5 text-[9px] font-medium text-[#948a9f]">
              By Indrajeet Kumar
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="flex size-8 items-center justify-center rounded-full text-[#776d83] transition hover:bg-[#eee7fb] lg:hidden"
        >
          <X className="size-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onNewChat}
        className="mt-8 flex w-full items-center gap-3 rounded-[15px] bg-[#5c32a6] px-4 py-3 text-left text-[13px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(92,50,166,0.65)] transition hover:-translate-y-0.5 hover:bg-[#4e288f]"
      >
        <MessageSquarePlus className="size-[17px]" />
        Start a new chat
        <ArrowUpRight className="ml-auto size-4 opacity-75" />
      </button>

      <div className="mt-8 flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <FolderKanban className="size-4 text-[#7955ad]" />
          <h2 className="text-[11px] font-extrabold uppercase tracking-[1.5px] text-[#776d83]">
            Projects
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowProjectForm((current) => !current)}
          aria-label="Create project"
          className="flex size-7 items-center justify-center rounded-full text-[#7955ad] transition hover:bg-[#eee7fb]"
        >
          <Plus className="size-4" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showProjectForm && (
          <motion.form
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            onSubmit={submitProject}
            className="mt-2 overflow-hidden"
          >
            <div className="rounded-[14px] border border-[#e2dbee] bg-white p-2">
              <input
                autoFocus
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="Give your project a name"
                aria-label="Project name"
                className="w-full bg-transparent px-2 py-1.5 text-[12px] text-[#20182d] outline-none placeholder:text-[#a39aac]"
              />
              <div className="mt-1 flex justify-end">
                <button
                  type="submit"
                  className="rounded-full bg-[#eee7fb] px-3 py-1 text-[11px] font-bold text-[#5c32a6] transition hover:bg-[#e2dbee]"
                >
                  Add project
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <nav aria-label="Projects" className="mt-3 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {projects.map((project) => {
          const isActive = project.id === activeProjectId;
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => onSelectProject(project.id)}
              aria-current={isActive ? "page" : undefined}
              className={`group flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition ${
                isActive
                  ? "bg-[#eee7fb] text-[#5c32a6]"
                  : "text-[#534b60] hover:bg-white/80 hover:text-[#20182d]"
              }`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-[11px] ${
                  PROJECT_COLOR_CLASSES[project.color]
                }`}
              >
                <FolderKanban className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                {project.name}
              </span>
              {isActive && <span className="size-1.5 rounded-full bg-[#8b5cf6]" />}
            </button>
          );
        })}
        {projects.length === 0 && (
          <p className="px-3 py-4 text-[12px] leading-5 text-[#81778b]">
            Your projects will show up here.
          </p>
        )}
      </nav>

      <button
        type="button"
        onClick={() => setShowProjectForm(true)}
        className="mt-3 flex w-full items-center gap-2 rounded-[13px] border border-dashed border-[#d8cceb] px-3 py-2.5 text-[12px] font-semibold text-[#7955ad] transition hover:border-[#ad91d2] hover:bg-white/70"
      >
        <FolderPlus className="size-4" />
        Add a project
      </button>

      <button
        type="button"
        onClick={() => setSettingsOpen(true)}
        aria-haspopup="dialog"
        className="mt-4 flex w-full items-center gap-3 rounded-[13px] px-3 py-2.5 text-left text-[12px] font-semibold text-[#534b60] transition hover:bg-[#eee7fb]/70 hover:text-[#5c32a6]"
      >
        <Settings className="size-4" />
        Settings
      </button>

      <div className="mt-5 rounded-[16px] border border-[#e5dff0] bg-white/70 p-3">
        <div className="flex items-center gap-2 text-[#7955ad]">
          <Sparkles className="size-3.5" />
          <span className="text-[10px] font-extrabold uppercase tracking-[1.2px]">
            Made for your ideas
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-[17px] text-[#776d83]">
          Keep every conversation close to the project it belongs to.
        </p>
      </div>

      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#20182d]/35 p-4 backdrop-blur-sm"
            onClick={() => setSettingsOpen(false)}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="workspace-settings-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90vh] w-full max-w-[400px] overflow-y-auto rounded-[22px] border border-[#e2dbee] bg-[#fdfcff] p-5 shadow-[0_24px_70px_-20px_rgba(32,24,45,0.42)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#7955ad]">
                    Workspace
                  </p>
                  <h2
                    id="workspace-settings-title"
                    className="mt-1 font-display text-[22px] font-extrabold tracking-[-0.5px] text-[#20182d]"
                  >
                    Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close settings"
                  className="flex size-8 items-center justify-center rounded-full text-[#776d83] transition hover:bg-[#eee7fb]"
                >
                  <X className="size-4" />
                </button>
              </div>

              <section className="mt-5 rounded-[16px] border border-[#e8e2ee] bg-white px-4 py-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[1.1px] text-[#7955ad]">
                  Appearance
                </h3>
                <div
                  aria-label="Color theme"
                  className="mt-2 grid grid-cols-2 gap-2"
                  role="group"
                >
                  {(["light", "dark"] as const).map((themeOption) => {
                    const selected = theme === themeOption;
                    const Icon = themeOption === "light" ? Sun : Moon;
                    return (
                      <button
                        key={themeOption}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onThemeChange(themeOption)}
                        style={{
                          backgroundColor: selected
                            ? themeOption === "dark"
                              ? "#342d3f"
                              : "#f5f1fa"
                            : theme === "dark"
                              ? "#211d29"
                              : "#ffffff",
                          color: selected
                            ? themeOption === "dark"
                              ? "#e9e1f4"
                              : "#68419f"
                            : theme === "dark"
                              ? "#b3aabe"
                              : "#776d83",
                          borderColor: selected
                            ? themeOption === "dark"
                              ? "#7955ad"
                              : "#d8cceb"
                            : theme === "dark"
                              ? "#3a3444"
                              : "#e8e2ee",
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition"
                      >
                        <Icon className="size-4" />
                        {themeOption === "light" ? "Light" : "Dark"}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="mt-5 rounded-[16px] border border-[#e8e2ee] bg-white px-4 py-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[1.1px] text-[#7955ad]">
                  Chat preferences
                </h3>
                <div className="mt-2 divide-y divide-[#f0edf3]">
                  <SettingsToggle
                    label="Enter to send"
                    description="Press Enter to send; Shift + Enter adds a line."
                    checked={enterToSend}
                    onChange={onEnterToSendChange}
                  />
                  <SettingsToggle
                    label="Show prompt suggestions"
                    description="Show starter prompts when a project chat is empty."
                    checked={showSuggestions}
                    onChange={onShowSuggestionsChange}
                  />
                </div>
              </section>

              <section className="mt-3 rounded-[16px] border border-[#e8e2ee] bg-white p-4">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[1.1px] text-[#7955ad]">
                  Model settings
                </h3>
                <label className="mt-3 block text-[11px] font-semibold text-[#776d83]">
                  Response mode
                  <select
                    value={modelMode}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (isModelMode(value)) {
                        onModelModeChange(value);
                      }
                    }}
                    style={{
                      backgroundColor: MODEL_OPTIONS[modelMode].color.background,
                      color: MODEL_OPTIONS[modelMode].color.foreground,
                      borderColor: MODEL_OPTIONS[modelMode].color.border,
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#e8e2ee] bg-[#fdfcff] px-3 py-2 text-[12px] font-semibold text-[#40384b] outline-none focus:border-[#7955ad]"
                  >
                    {Object.entries(MODEL_OPTIONS).map(([value, option]) => (
                      <option
                        key={value}
                        value={value}
                        style={{
                          backgroundColor: option.color.background,
                          color: option.color.foreground,
                        }}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <p
                  style={{
                    backgroundColor: MODEL_OPTIONS[modelMode].color.background,
                    color: MODEL_OPTIONS[modelMode].color.foreground,
                    border: `1px solid ${MODEL_OPTIONS[modelMode].color.border}`,
                  }}
                  className="mt-3 rounded-full px-3 py-2 text-center text-[12px] font-bold"
                >
                  {MODEL_OPTIONS[modelMode].label}
                </p>
                <p className="mt-3 text-[12px] leading-[18px] text-[#776d83]">
                  {MODEL_OPTIONS[modelMode].description}
                </p>
                {modelMode === "further" && (
                  <>
                    <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-[#68419f]">
                      <Sparkles className="size-3.5" />
                      Managed by Toki Moki Further
                    </p>
                  </>
                )}
              </section>

              <section className="mt-3 rounded-[16px] border border-[#e8e2ee] bg-white p-4">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[1.1px] text-[#7955ad]">
                  Chat history
                </h3>
                <p className="mt-2 text-[11px] leading-[17px] text-[#776d83]">
                  Chats are grouped by project and kept in this browser tab for the current session.
                </p>
              </section>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sidebar(props: SidebarProps) {
  const contentProps = {
    projects: props.projects,
    activeProjectId: props.activeProjectId,
    enterToSend: props.enterToSend,
    showSuggestions: props.showSuggestions,
    modelMode: props.modelMode,
    theme: props.theme,
    onSelectProject: props.onSelectProject,
    onCreateProject: props.onCreateProject,
    onNewChat: props.onNewChat,
    onCloseMobile: props.onCloseMobile,
    onEnterToSendChange: props.onEnterToSendChange,
    onShowSuggestionsChange: props.onShowSuggestionsChange,
    onThemeChange: props.onThemeChange,
    onModelModeChange: props.onModelModeChange,
  };

  return (
    <>
      <aside className="site-nav-bg hidden h-dvh w-[276px] shrink-0 border-r border-[#e2dbee] bg-white/85 lg:block">
        <SidebarContent {...contentProps} />
      </aside>

      <AnimatePresence>
        {props.mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={props.onCloseMobile}
              className="absolute inset-0 bg-[#20182d]/35 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="relative z-10 h-full w-[286px] border-r border-[#e2dbee] bg-[#f9f8fc] shadow-2xl"
            >
              <SidebarContent {...contentProps} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
