import { useState } from "react";
import { FolderKanban, Plus } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import FigmaShareBar from "../components/FigmaShareBar";
import SharedCanvasBoard from "../components/SharedCanvasBoard";
import type { SharedComment } from "../types/workspace";

export default function ProjectsView() {
  const { activeWorkspace, switchWorkspace, workspaces, projects, createProject } =
    useWorkspace();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string>(projects[0]?.id ?? "");
  const [comments, setComments] = useState<SharedComment[]>([
    {
      id: "pc-1",
      author: "Riya Sharma",
      initials: "RS",
      color: "#0ea5e9",
      target: "Accessibility Contrast Audit",
      text: "Let's pin the latest 3-model AI Council prompt right next to the ledger spec.",
      time: "18m ago",
      resolved: false,
    },
    {
      id: "pc-2",
      author: "Aarav Mehta",
      initials: "AM",
      color: "#10b981",
      target: "Design Note · Key Security",
      text: "Confirmed: Team members can view outputs without exposing the org API secret.",
      time: "42m ago",
      resolved: true,
    },
  ]);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const teamWorkspace = workspaces.find((w) => w.type === "team");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name.trim(), desc.trim() || "Figma-style shared AI canvas");
    setName("");
    setDesc("");
    setShowForm(false);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Figma-Style Multiplayer Bar */}
      <FigmaShareBar
        resourceTitle={
          activeProject
            ? `Shared Canvas · ${activeProject.name}`
            : `Shared Canvas · ${activeWorkspace.name}`
        }
        comments={comments}
        onAddComment={(target, text) =>
          setComments((prev) => [
            {
              id: `pc-${Date.now()}`,
              author: "Indrajeet Kumar",
              initials: "IK",
              color: "#5c32a6",
              target,
              text,
              time: "Just now",
              resolved: false,
            },
            ...prev,
          ])
        }
        onToggleResolveComment={(id) =>
          setComments((prev) =>
            prev.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c)),
          )
        }
        targetOptions={[
          "Accessibility Contrast Audit",
          "Design Note · Key Security",
          "Shared Prompt Board",
          "Team Permissions",
        ]}
        versions={[
          {
            id: "pv-1",
            label: "v2 · Added Council synthesis cards",
            time: "18m ago",
            author: "Riya Sharma",
          },
          {
            id: "pv-2",
            label: "v1 · Initial shared canvas",
            time: "2h ago",
            author: "Indrajeet Kumar",
          },
        ]}
      />

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e2dbee] bg-white p-5">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
            05 / SHARED TEAM CANVAS (FIGMA-STYLE)
          </p>
          <h1 className="mt-1 font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-1px] text-[#20182d]">
            {activeWorkspace.type === "team"
              ? `Shared Team Canvas · ${activeWorkspace.name}`
              : `Shared Canvas · ${activeWorkspace.name}`}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#534b60]">
            Drag AI cards, sticky notes, and section frames freely; drop comment pins; or generate
            new AI outputs directly on the shared artboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeWorkspace.type === "personal" && teamWorkspace && (
            <button
              type="button"
              onClick={() => switchWorkspace(teamWorkspace.id)}
              className="rounded-[100px] border border-[#d8cceb] bg-[#eee7fb] px-4 py-2 text-[12.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
            >
              Switch to Team Canvas ({teamWorkspace.name})
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-4 py-2 text-[12.5px] font-bold text-white hover:opacity-90"
          >
            <Plus className="size-4" />
            New Canvas File
          </button>
        </div>
      </section>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-[22px] border border-[#d8cceb] bg-[#eee7fb]/70 p-5"
        >
          <h2 className="text-[16px] font-bold text-[#20182d]">Create Shared Canvas File</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Canvas name"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[14px] text-[#20182d] focus:outline-none"
            />
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Short description"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[14px] text-[#20182d] focus:outline-none"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-[#d8cceb] bg-white px-4 py-2 text-[12.5px] font-bold text-[#534b60]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#5c32a6] px-5 py-2 text-[12.5px] font-bold text-white"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Interactive Figma-Style Canvas Board */}
      <SharedCanvasBoard
        onAddExternalComment={(c) => setComments((prev) => [c, ...prev])}
      />

      {/* Workspace Canvas Files List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((proj) => {
          const isSelected = activeProject?.id === proj.id;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => setActiveProjectId(proj.id)}
              className={`flex flex-col justify-between rounded-[22px] border p-4 text-left transition-all ${
                isSelected
                  ? "border-[#5c32a6] bg-[#eee7fb]/65"
                  : "border-[#e2dbee] bg-white hover:bg-[#f9f8fc]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex size-9 items-center justify-center rounded-2xl bg-[#eee7fb] text-[#5c32a6]">
                    <FolderKanban className="size-4" />
                  </span>
                  <span className="rounded-full border border-[#d8cceb] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5c32a6]">
                    {activeWorkspace.type === "personal" ? "Private · Can edit" : "Team · Can edit"}
                  </span>
                </div>
                <h2 className="mt-3 text-[16px] font-bold text-[#20182d]">{proj.name}</h2>
                <p className="mt-1 text-[12.5px] leading-[18px] text-[#534b60]">
                  {proj.description}
                </p>
              </div>
              <p className="mt-3 text-[11px] font-semibold text-[#534b60]">
                {proj.savedItemsCount} saved items · Updated {proj.updatedAt}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
