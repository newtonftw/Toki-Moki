import { useState } from "react";
import { FolderKanban, Plus, Pin, MousePointer2, MessageSquarePlus } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import FigmaShareBar from "../components/FigmaShareBar";
import GlowBorderCard from "../components/GlowBorderCard";
import type { SharedComment } from "../types/workspace";

export default function ProjectsView() {
  const { activeWorkspace, projects, createProject } = useWorkspace();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string>(projects[0]?.id ?? "");
  const [newPinNote, setNewPinNote] = useState("");
  const [extraNotes, setExtraNotes] = useState<Record<string, string[]>>({});
  const [comments, setComments] = useState<SharedComment[]>([
    {
      id: "pc-1",
      author: "Riya Sharma",
      initials: "RS",
      color: "#0ea5e9",
      target: "Canvas Card 1",
      text: "Let's pin the latest 3-model AI Council prompt right next to the ledger spec.",
      time: "18m ago",
      resolved: false,
    },
    {
      id: "pc-2",
      author: "Aarav Mehta",
      initials: "AM",
      color: "#10b981",
      target: "Canvas Card 2",
      text: "Confirmed: Team members can view outputs without exposing the org API secret.",
      time: "42m ago",
      resolved: true,
    },
  ]);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name.trim(), desc.trim() || "Figma-style shared AI canvas");
    setName("");
    setDesc("");
    setShowForm(false);
  }

  function handleAddSticky(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProject || !newPinNote.trim()) return;
    setExtraNotes((prev) => ({
      ...prev,
      [activeProject.id]: [...(prev[activeProject.id] ?? []), newPinNote.trim()],
    }));
    setNewPinNote("");
  }

  const combinedNotes = activeProject
    ? [...activeProject.pinnedNotes, ...(extraNotes[activeProject.id] ?? [])]
    : [];

  return (
    <div className="flex flex-col gap-6">
      {/* Figma-Style Multiplayer Bar */}
      <FigmaShareBar
        resourceTitle={
          activeProject
            ? `Shared Canvas · ${activeProject.name}`
            : `Shared Work · ${activeWorkspace.name}`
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
          "Canvas Card 1",
          "Canvas Card 2",
          "Shared Prompt Board",
          "Team Permissions",
        ]}
        versions={[
          { id: "pv-1", label: "v2 · Added Council synthesis cards", time: "18m ago", author: "Riya Sharma" },
          { id: "pv-2", label: "v1 · Initial shared canvas", time: "2h ago", author: "Indrajeet Kumar" },
        ]}
      />

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
            05 / SHARED WORK & PROJECTS (FIGMA-STYLE CANVAS)
          </p>
          <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
            Shared Canvases in {activeWorkspace.name}
          </h1>
          <p className="mt-1 text-[14px] text-[#534b60]">
            Collaborate on saved AI answers, prompt boards, and pinned comments with{" "}
            <strong>Can edit / Can view</strong> permissions — scoped strictly to this workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13px] font-bold text-white hover:opacity-90"
        >
          <Plus className="size-4" />
          New Shared Canvas
        </button>
      </section>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-[22px] border border-[#d8cceb] bg-[#eee7fb]/70 p-5"
        >
          <h2 className="text-[16px] font-bold text-[#20182d]">Create Shared Project Canvas</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Canvas / Project name"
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

      {/* Figma-Style Project Files Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((proj) => {
          const isSelected = activeProject?.id === proj.id;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => setActiveProjectId(proj.id)}
              className={`flex flex-col justify-between rounded-[22px] border p-5 text-left transition-all ${
                isSelected
                  ? "border-[#5c32a6] bg-[#eee7fb]/65 shadow-[0_14px_28px_-14px_rgba(92,50,166,0.28)]"
                  : "border-[#e2dbee] bg-white hover:bg-[#f9f8fc]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-[#eee7fb] text-[#5c32a6]">
                    <FolderKanban className="size-5" />
                  </span>
                  <span className="rounded-full border border-[#d8cceb] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5c32a6]">
                    {activeWorkspace.type === "personal" ? "Private · Can edit" : "Shared · Can edit"}
                  </span>
                </div>
                <h2 className="mt-3 text-[18px] font-bold text-[#20182d]">{proj.name}</h2>
                <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                  {proj.description}
                </p>
              </div>
              <p className="mt-4 text-[11.5px] font-semibold text-[#534b60]">
                {proj.savedItemsCount} saved items · Updated {proj.updatedAt}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Shared Canvas Board (Figma-like dotted artboard with pinned cards & live cursor tag) */}
      {activeProject && (
        <GlowBorderCard innerClassName="bg-[#f9f8fc] p-6">
          <div
            className="relative rounded-[18px] border border-[#e2dbee] p-5"
            style={{
              backgroundImage: "radial-gradient(#d8cceb 1.1px, transparent 1.1px)",
              backgroundSize: "18px 18px",
              backgroundColor: "#fbfaff",
            }}
          >
            {/* Simulated teammate live cursor badge */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#20182d] px-3 py-1 text-[11px] font-bold text-white">
                  Canvas: {activeProject.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                  <MousePointer2 className="size-3" />
                  Riya Sharma (editing)
                </span>
              </div>

              <form onSubmit={handleAddSticky} className="flex gap-2">
                <input
                  type="text"
                  value={newPinNote}
                  onChange={(e) => setNewPinNote(e.target.value)}
                  placeholder="Pin a note or AI finding to board..."
                  className="w-60 rounded-full border border-[#e2dbee] bg-white px-3.5 py-1.5 text-[12.5px] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#5c32a6] px-3.5 py-1.5 text-[12px] font-bold text-white"
                >
                  <MessageSquarePlus className="size-3.5" />
                  Pin Card
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {combinedNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="relative rounded-[18px] border border-[#d8cceb] bg-white p-4 shadow-[0_10px_24px_-12px_rgba(32,24,45,0.18)]"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                    <span className="inline-flex items-center gap-1">
                      <Pin className="size-3" />
                      Canvas Card {idx + 1}
                    </span>
                    <span className="rounded-full bg-[#eee7fb] px-2 py-0.5 text-[10px]">
                      {comments.filter((c) => c.target === `Canvas Card ${idx + 1}`).length}{" "}
                      comments
                    </span>
                  </div>
                  <p className="mt-2.5 text-[13.5px] leading-[20px] text-[#20182d]">{note}</p>
                </div>
              ))}
            </div>
          </div>
        </GlowBorderCard>
      )}
    </div>
  );
}
