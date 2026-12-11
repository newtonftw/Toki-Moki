import { Users2, ArrowRight, Sparkles } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { AccessSource } from "../types/workspace";
import { credentialBadgeClasses, credentialLabel } from "../utils/format";

export default function TeamsView() {
  const {
    activeWorkspace,
    aiTeams,
    permittedModels,
    updateTeamRoleModel,
    setActiveNav,
  } = useWorkspace();

  const allowedSources: AccessSource[] =
    activeWorkspace.type === "personal"
      ? ["platform", "personal_byok"]
      : ["platform", "team_byok"];

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
              03 / AI TEAMS
            </p>
            <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
              Reusable Role-Based Model Teams
            </h1>
            <p className="mt-1 max-w-[680px] text-[14px] text-[#534b60]">
              Assign specific models and credential sources to Planner, Specialist, Critic, and
              Synthesizer roles. Templates keep workflows predictable without complex drag-and-drop
              graphs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav("tasks")}
            className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13px] font-bold text-white hover:opacity-90"
          >
            Run Multi-AI Task
            <ArrowRight className="size-4" />
          </button>
        </div>
      </section>

      {aiTeams.length === 0 ? (
        <div className="rounded-[22px] border border-[#e2dbee] bg-[#f0ebf8]/70 p-8 text-center">
          <Users2 className="mx-auto size-8 text-[#5c32a6]" />
          <h2 className="mt-3 text-[18px] font-bold text-[#20182d]">
            No custom teams yet in {activeWorkspace.name}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#534b60]">
            Switch to My Workspace or Product Research to inspect pre-configured team templates, or
            launch a Multi-AI Task directly.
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
                  onClick={() => setActiveNav("tasks")}
                  className="rounded-[100px] border border-[#d8cceb] bg-[#f9f8fc] px-4 py-2 text-[12.5px] font-bold text-[#5c32a6] hover:bg-[#eee7fb]"
                >
                  Use Template →
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e2dbee] text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Responsibility</th>
                      <th className="py-2.5 pr-4">Assigned Model</th>
                      <th className="py-2.5">Credential Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2dbee]/60">
                    {team.roles.map((r, idx) => (
                      <tr key={r.role} className="align-top">
                        <td className="py-3 pr-4 font-bold text-[#20182d]">{r.role}</td>
                        <td className="py-3 pr-4 text-[#534b60]">
                          <p>{r.responsibility}</p>
                          <p className="mt-0.5 text-[11.5px] text-[#5c32a6]">
                            Output: {r.exampleOutput}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            aria-label={`Model for ${r.role}`}
                            value={r.modelRef}
                            onChange={(e) =>
                              updateTeamRoleModel(team.id, idx, e.target.value, r.accessSource)
                            }
                            className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px] font-semibold text-[#20182d]"
                          >
                            {permittedModels.map((m) => (
                              <option key={m.modelRef} value={m.modelRef}>
                                {m.providerName} · {m.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3">
                          <select
                            aria-label={`Source for ${r.role}`}
                            value={r.accessSource}
                            onChange={(e) =>
                              updateTeamRoleModel(
                                team.id,
                                idx,
                                r.modelRef,
                                e.target.value as AccessSource,
                              )
                            }
                            className={`rounded-full border px-3 py-1.5 text-[12px] font-bold ${credentialBadgeClasses(
                              r.accessSource,
                            )}`}
                          >
                            {allowedSources.map((s) => (
                              <option key={s} value={s}>
                                {credentialLabel(s)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
