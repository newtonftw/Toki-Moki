import { useState } from "react";
import { FolderKanban, Plus, Pin } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";

export default function ProjectsView() {
  const { activeWorkspace, projects, createProject } = useWorkspace();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [showForm, setShowForm] = useState(false);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name.trim(), desc.trim() || "Workspace project");
    setName("");
    setDesc("");
    setShowForm(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
            05 / PROJECTS
          </p>
          <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
            Projects in {activeWorkspace.name}
          </h1>
          <p className="mt-1 text-[14px] text-[#534b60]">
            Saved model responses, prompts, and context notes stay scoped strictly to this
            workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13px] font-bold text-white hover:opacity-90"
        >
          <Plus className="size-4" />
          New Project
        </button>
      </section>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-[22px] border border-[#d8cceb] bg-[#eee7fb]/70 p-5"
        >
          <h2 className="text-[16px] font-bold text-[#20182d]">Create Workspace Project</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project name"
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((proj) => (
          <article
            key={proj.id}
            className="flex flex-col justify-between rounded-[22px] border border-[#e2dbee] bg-white p-5 shadow-[0_12px_24px_-14px_rgba(32,24,45,0.12)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-[#eee7fb] text-[#5c32a6]">
                  <FolderKanban className="size-5" />
                </span>
                <span className="rounded-full bg-[#f9f8fc] px-2.5 py-1 text-[11px] font-bold text-[#534b60]">
                  {proj.savedItemsCount} saved items
                </span>
              </div>
              <h2 className="mt-4 text-[19px] font-bold text-[#20182d]">{proj.name}</h2>
              <p className="mt-1 text-[13.5px] leading-[20px] text-[#534b60]">
                {proj.description}
              </p>

              <div className="mt-4 space-y-2 border-t border-[#e2dbee] pt-3">
                {proj.pinnedNotes.map((note, idx) => (
                  <p
                    key={idx}
                    className="flex items-start gap-2 rounded-[12px] bg-[#f9f8fc] p-2.5 text-[12px] leading-[17px] text-[#20182d]"
                  >
                    <Pin className="mt-0.5 size-3.5 shrink-0 text-[#5c32a6]" />
                    <span>{note}</span>
                  </p>
                ))}
              </div>
            </div>

            <p className="mt-4 text-[11.5px] font-medium text-[#534b60]">
              Updated {proj.updatedAt}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
