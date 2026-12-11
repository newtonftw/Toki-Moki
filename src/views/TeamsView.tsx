import { useState } from "react";
import { Users2, ArrowRight, Sparkles, Plus } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import GlowBorderCard from "../components/GlowBorderCard";
import type { AccessSource } from "../types/workspace";
import { credentialBadgeClasses, credentialLabel } from "../utils/format";

export default function TeamsView() {
  const {
    activeWorkspace,
    aiTeams,
    permittedModels,
    setSelectedTeamId,
    updateTeamRoleModel,
    createTwoModelTeam,
    setActiveNav,
  } = useWorkspace();

  const allowedSources: AccessSource[] =
    activeWorkspace.type === "personal"
      ? ["platform", "personal_byok"]
      : ["platform", "team_byok"];

  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [modelARef, setModelARef] = useState(
    permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
  );
  const [modelBRef, setModelBRef] = useState(
    permittedModels[1]?.modelRef ?? permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
  );
  const [roleA, setRoleA] = useState("Builder / Proposer");
  const [roleB, setRoleB] = useState("Critic / Reviewer");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const defaultSrc: AccessSource =
      activeWorkspace.type === "personal" ? "platform" : "team_byok";
    createTwoModelTeam({
      name: name.trim(),
      description:
        desc.trim() ||
        "Custom 2-AI-model pair collaborating through parallel drafting, peer critique, and final synthesis.",
      modelARef,
      sourceA: defaultSrc,
      roleA,
      modelBRef,
      sourceB: "platform",
      roleB,
    });
    setName("");
    setDesc("");
    setShowNew(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
              03 / AI TEAMS (2-MODEL PAIRS)
            </p>
            <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
              Two-Model AI Teams
            </h1>
            <p className="mt-1 max-w-[700px] text-[14px] text-[#534b60]">
              Every AI Team pairs exactly <strong>2 AI models</strong> (Model A & Model B) that
              collaborate on a task: parallel generation, cross-critique, and a single refined
              synthesis—keeping cost, latency, and error reinforcement bounded.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowNew((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-[100px] border border-[#d8cceb] bg-[#eee7fb] px-4 py-2.5 text-[13px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
            >
              <Plus className="size-4" />
              New 2-Model Team
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("tasks")}
              className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13px] font-bold text-white hover:opacity-90"
            >
              Run Multi-AI Task
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="rounded-[22px] border border-[#d8cceb] bg-[#eee7fb]/75 p-5"
        >
          <h2 className="text-[16px] font-bold text-[#20182d]">
            Create a 2-AI-Model Team ({activeWorkspace.name})
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Team name (e.g. Product Launch Pair)"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13.5px]"
            />
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Short description"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13.5px]"
            />
            <div className="flex flex-col gap-1.5 rounded-[16px] border border-[#e2dbee] bg-white p-3">
              <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                Model A
              </span>
              <select
                value={modelARef}
                onChange={(e) => setModelARef(e.target.value)}
                className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[13px] font-semibold"
              >
                {permittedModels.map((m) => (
                  <option key={m.modelRef} value={m.modelRef}>
                    {m.providerName} · {m.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={roleA}
                onChange={(e) => setRoleA(e.target.value)}
                placeholder="Role A"
                className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px]"
              />
            </div>
            <div className="flex flex-col gap-1.5 rounded-[16px] border border-[#e2dbee] bg-white p-3">
              <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-sky-700">
                Model B
              </span>
              <select
                value={modelBRef}
                onChange={(e) => setModelBRef(e.target.value)}
                className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[13px] font-semibold"
              >
                {permittedModels.map((m) => (
                  <option key={m.modelRef} value={m.modelRef}>
                    {m.providerName} · {m.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={roleB}
                onChange={(e) => setRoleB(e.target.value)}
                placeholder="Role B"
                className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px]"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-full border border-[#d8cceb] bg-white px-4 py-2 text-[12.5px] font-bold text-[#534b60]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#5c32a6] px-5 py-2 text-[12.5px] font-bold text-white"
            >
              Save 2-Model Team
            </button>
          </div>
        </form>
      )}

      {aiTeams.length === 0 ? (
        <div className="rounded-[22px] border border-[#e2dbee] bg-[#f0ebf8]/70 p-8 text-center">
          <Users2 className="mx-auto size-8 text-[#5c32a6]" />
          <h2 className="mt-3 text-[18px] font-bold text-[#20182d]">
            No 2-model teams yet in {activeWorkspace.name}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#534b60]">
            Click “New 2-Model Team” above to pair two models inside this workspace.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {aiTeams.map((team) => (
            <section
              key={team.id}
              className="rounded-[24px] border border-[#e2dbee] bg-white p-6 shadow-[0_10px_24px_-14px_rgba(32,24,45,0.12)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dbee] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[20px] font-bold text-[#20182d]">{team.name}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eee7fb] px-3 py-0.5 text-[11px] font-bold text-[#5c32a6]">
                      <Sparkles className="size-3" />
                      {team.templateTag}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-[#534b60]">{team.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeamId(team.id);
                    setActiveNav("tasks");
                  }}
                  className="rounded-[100px] border border-[#d8cceb] bg-[#f9f8fc] px-4 py-2 text-[12.5px] font-bold text-[#5c32a6] hover:bg-[#eee7fb]"
                >
                  Run 2-Model Team →
                </button>
              </div>

              {/* Exactly 2 AI Model Cards side by side */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {team.roles.map((r, idx) => {
                  const roleIdx = idx as 0 | 1;
                  return (
                    <GlowBorderCard
                      key={r.slot}
                      gradient={
                        idx === 0
                          ? "conic-gradient(from 0deg, #5c32a6, #8b5cf6, #c4b5fd, #5c32a6)"
                          : "conic-gradient(from 180deg, #145aaf, #38bdf8, #8b5cf6, #145aaf)"
                      }
                      innerClassName="bg-[#f9f8fc] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                            {r.slot}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${credentialBadgeClasses(
                              r.accessSource,
                            )}`}
                          >
                            {credentialLabel(r.accessSource)}
                          </span>
                        </div>
                        <h3 className="mt-1 text-[17px] font-bold text-[#20182d]">{r.role}</h3>
                        <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                          {r.responsibility}
                        </p>
                        <p className="mt-1.5 text-[12px] font-medium text-[#5c32a6]">
                          Output: {r.exampleOutput}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-2 border-t border-[#e2dbee] pt-3 sm:grid-cols-2">
                        <select
                          aria-label={`Model for ${r.slot}`}
                          value={r.modelRef}
                          onChange={(e) =>
                            updateTeamRoleModel(team.id, roleIdx, e.target.value, r.accessSource)
                          }
                          className="rounded-full border border-[#e2dbee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#20182d]"
                        >
                          {permittedModels.map((m) => (
                            <option key={m.modelRef} value={m.modelRef}>
                              {m.providerName} · {m.name}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Source for ${r.slot}`}
                          value={r.accessSource}
                          onChange={(e) =>
                            updateTeamRoleModel(
                              team.id,
                              roleIdx,
                              r.modelRef,
                              e.target.value as AccessSource,
                            )
                          }
                          className="rounded-full border border-[#e2dbee] bg-white px-3 py-1.5 text-[12px] font-bold text-[#5c32a6]"
                        >
                          {allowedSources.map((s) => (
                            <option key={s} value={s}>
                              {credentialLabel(s)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </GlowBorderCard>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
