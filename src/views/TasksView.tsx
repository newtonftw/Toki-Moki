import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  GitBranch,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { MultiAITask, StageStatus, TaskStage } from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
} from "../utils/format";

function stageBadge(status: StageStatus) {
  switch (status) {
    case "queued":
      return "bg-zinc-100 text-zinc-600 border-zinc-200";
    case "running":
      return "bg-[#eee7fb] text-[#5c32a6] border-[#c4b5fd] animate-pulse";
    case "succeeded":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "failed":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "skipped":
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

export default function TasksView() {
  const {
    activeWorkspace,
    aiTeams,
    selectedTeamId,
    setSelectedTeamId,
    permittedModels,
    tasks,
    addOrUpdateTask,
    recordCreditLifecycle,
    limitPolicy,
  } = useWorkspace();

  const selectedTeam =
    aiTeams.find((t) => t.id === selectedTeamId) ?? aiTeams[0] ?? null;

  const [goalPrompt, setGoalPrompt] = useState(
    "Evaluate whether to use rolling 6-hour windows or fixed UTC windows for our India MVP launch.",
  );
  const [simulateStageFailure, setSimulateStageFailure] = useState(false);
  const [activeTask, setActiveTask] = useState<MultiAITask | null>(tasks[0] ?? null);
  const [selectedStageId, setSelectedStageId] = useState<string>(
    tasks[0]?.stages[0]?.id ?? "",
  );

  const timerRef = useRef<number | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    setActiveTask(tasks[0] ?? null);
    setSelectedStageId(tasks[0]?.stages[0]?.id ?? "");
  }, [activeWorkspace.id]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const modelA = selectedTeam?.roles[0] ?? {
    slot: "Model A" as const,
    role: "Builder / Proposer",
    modelRef: permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
    accessSource: "platform" as const,
  };
  const modelB = selectedTeam?.roles[1] ?? {
    slot: "Model B" as const,
    role: "Critic / Reviewer",
    modelRef: permittedModels[1]?.modelRef ?? permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
    accessSource: (activeWorkspace.type === "personal" ? "platform" : "team_byok") as "platform" | "team_byok",
  };

  const previewCredits =
    (modelA.accessSource === "platform" ? 5 : 0) +
    (modelB.accessSource === "platform" ? 5 : 0);
  const previewCostInr =
    (modelA.accessSource === "platform" ? 0 : 0.34) +
    (modelB.accessSource === "platform" ? 0 : 0.38);

  function buildInitialStages(): TaskStage[] {
    return [
      {
        id: "st-a-parallel",
        title: "Parallel Draft & Primary Response",
        role: `Model A · ${modelA.role}`,
        modelRef: modelA.modelRef,
        accessSource: modelA.accessSource,
        status: "queued",
        output: "",
        tokens: 0,
        costInr: 0,
        creditsUsed: 0,
        durationMs: 0,
      },
      {
        id: "st-b-parallel",
        title: "Parallel Counter-Analysis",
        role: `Model B · ${modelB.role}`,
        modelRef: modelB.modelRef,
        accessSource: modelB.accessSource,
        status: "queued",
        output: "",
        tokens: 0,
        costInr: 0,
        creditsUsed: 0,
        durationMs: 0,
      },
      {
        id: "st-b-review",
        title: "Cross-Review & Gap Check",
        role: `Model B · ${modelB.role}`,
        modelRef: modelB.modelRef,
        accessSource: modelB.accessSource,
        status: "queued",
        dependsOn: ["st-a-parallel", "st-b-parallel"],
        output: "",
        tokens: 0,
        costInr: 0,
        creditsUsed: 0,
        durationMs: 0,
      },
      {
        id: "st-a-synth",
        title: "Refined Final Synthesis",
        role: `Model A · ${modelA.role}`,
        modelRef: modelA.modelRef,
        accessSource: modelA.accessSource,
        status: "queued",
        dependsOn: ["st-b-review"],
        output: "",
        tokens: 0,
        costInr: 0,
        creditsUsed: 0,
        durationMs: 0,
      },
    ];
  }

  function runStageAt(taskSnapshot: MultiAITask, idx: number, failThird: boolean) {
    if (pausedRef.current || taskSnapshot.status === "cancelled") return;
    if (idx >= taskSnapshot.stages.length) {
      const totalCr = taskSnapshot.stages.reduce((s, st) => s + st.creditsUsed, 0);
      const totalInr = taskSnapshot.stages.reduce((s, st) => s + st.costInr, 0);
      const completed: MultiAITask = {
        ...taskSnapshot,
        status: "completed",
        actualCredits: totalCr,
        actualCostInr: Number(totalInr.toFixed(2)),
        finalSynthesis:
          "Synthesis: Fixed UTC 6-hour windows are simpler to explain, audit in `credit_ledger`, and reconcile against provider invoices, while rolling windows feel smoother for individual bursts. Always display the exact next refresh time in the user's local timezone.",
        caveats: [
          `Executed strictly between 2 AI models: ${modelA.modelRef} (Model A) and ${modelB.modelRef} (Model B).`,
          "Bounded to 4 stages (under workspace taskMaxCalls limit of " +
            limitPolicy.taskMaxCalls +
            ").",
          "No silent payer fallback triggered.",
        ],
      };
      setActiveTask(completed);
      addOrUpdateTask(completed);
      return;
    }

    const runningStages = taskSnapshot.stages.map((s, i) =>
      i === idx ? { ...s, status: "running" as StageStatus } : s,
    );
    const runningTask: MultiAITask = { ...taskSnapshot, stages: runningStages, status: "running" };
    setActiveTask(runningTask);
    setSelectedStageId(runningStages[idx].id);

    timerRef.current = window.setTimeout(() => {
      if (pausedRef.current) return;

      if (failThird && idx === 2) {
        const failedStages = runningStages.map((s, i) =>
          i === idx
            ? {
                ...s,
                status: "failed" as StageStatus,
                output:
                  "Provider timeout after 1 retry (429 / upstream timeout). Halted downstream Review & Synthesis to prevent unbounded billable calls.",
                durationMs: 1400,
              }
            : s,
        );
        const partial: MultiAITask = {
          ...runningTask,
          status: "partial_failure",
          stages: failedStages,
        };
        setActiveTask(partial);
        addOrUpdateTask(partial);
        return;
      }

      const st = runningStages[idx];
      const cr = st.accessSource === "platform" ? 2 : 0;
      const inr = st.accessSource === "platform" ? 0 : 0.19;
      const tok = 280 + idx * 45;
      const finishedStage: TaskStage = {
        ...st,
        status: "succeeded",
        output: generateSimulatedAnswer(
          goalPrompt,
          st.modelRef,
          st.accessSource,
          activeWorkspace.name,
          st.role,
        ),
        tokens: tok,
        creditsUsed: cr,
        costInr: inr,
        durationMs: 650 + idx * 120,
      };

      recordCreditLifecycle({
        modelRef: st.modelRef,
        accessSource: st.accessSource,
        reservedCredits: cr + 1,
        actualCredits: cr,
        tokens: tok,
        estimatedCostInr: inr,
        latencyMs: finishedStage.durationMs,
        reference: `Task stage: ${st.role}`,
      });

      const nextTask: MultiAITask = {
        ...runningTask,
        stages: runningStages.map((s, i) => (i === idx ? finishedStage : s)),
      };
      setActiveTask(nextTask);
      addOrUpdateTask(nextTask);
      runStageAt(nextTask, idx + 1, failThird);
    }, 650);
  }

  function handleStartTask(e: React.FormEvent) {
    e.preventDefault();
    if (!goalPrompt.trim()) return;
    pausedRef.current = false;

    const stages = buildInitialStages();
    const newTask: MultiAITask = {
      id: `task-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      title: goalPrompt.slice(0, 52),
      teamName: selectedTeam ? `${selectedTeam.name} (2-Model Pair)` : "2-Model Pair",
      prompt: goalPrompt,
      status: "running",
      createdAt: "Just now",
      estimatedCredits: previewCredits,
      estimatedCostInr: previewCostInr,
      actualCredits: 0,
      actualCostInr: 0,
      stages,
      finalSynthesis: "",
      caveats: [],
    };
    setActiveTask(newTask);
    addOrUpdateTask(newTask);
    runStageAt(newTask, 0, simulateStageFailure);
  }

  function handleRetryFailed() {
    if (!activeTask) return;
    pausedRef.current = false;
    const failedIdx = activeTask.stages.findIndex((s) => s.status === "failed");
    if (failedIdx === -1) return;
    runStageAt(activeTask, failedIdx, false);
  }

  function handlePauseOrResume() {
    if (!activeTask) return;
    if (activeTask.status === "running") {
      pausedRef.current = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setActiveTask({ ...activeTask, status: "paused" });
    } else if (activeTask.status === "paused") {
      pausedRef.current = false;
      const nextQueued = activeTask.stages.findIndex(
        (s) => s.status === "queued" || s.status === "running",
      );
      if (nextQueued !== -1) {
        runStageAt(activeTask, nextQueued, false);
      }
    }
  }

  function handleCancel() {
    if (!activeTask) return;
    pausedRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const cancelledStages = activeTask.stages.map((s) =>
      s.status === "queued" || s.status === "running"
        ? { ...s, status: "skipped" as StageStatus }
        : s,
    );
    const cancelled: MultiAITask = {
      ...activeTask,
      status: "cancelled",
      stages: cancelledStages,
      caveats: [
        "Run cancelled by user. Queued stages skipped; completed billable stages remain metered.",
      ],
    };
    setActiveTask(cancelled);
    addOrUpdateTask(cancelled);
  }

  const selectedStage =
    activeTask?.stages.find((s) => s.id === selectedStageId) ?? activeTask?.stages[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      {/* Task Launcher + Pre-Run Cost Preview */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
          04 / MULTI-AI TASKS
        </p>
        <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
          Staged Orchestration with Cost Preview
        </h1>

        <form onSubmit={handleStartTask} className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {aiTeams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTeamId(t.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                    selectedTeam?.id === t.id
                      ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
                      : "border-[#e2dbee] bg-[#f9f8fc] text-[#534b60]"
                  }`}
                >
                  {t.name}
                </button>
              ))}
              <span className="text-[12px] font-semibold text-[#5c32a6]">
                Pair: {modelA.modelRef} + {modelB.modelRef}
              </span>
            </div>
            <textarea
              rows={3}
              value={goalPrompt}
              onChange={(e) => setGoalPrompt(e.target.value)}
              placeholder="Describe the single user goal to execute across Plan → Parallel work → Review → Synthesis..."
              className="w-full rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3.5 text-[14px] text-[#20182d] focus:border-[#8b5cf6] focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-[#534b60]">
              <input
                type="checkbox"
                checked={simulateStageFailure}
                onChange={(e) => setSimulateStageFailure(e.target.checked)}
                className="accent-[#5c32a6]"
              />
              Simulate stage 3 provider timeout (test bounded partial-failure & retry)
            </label>
          </div>

          {/* Cost Preview Box */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-[20px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                Cost Preview Before Starting
              </p>
              <div className="mt-2 space-y-1.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#534b60]">Bounded stages</span>
                  <span className="font-bold text-[#20182d]">
                    4 stages · 2 AI models (max {limitPolicy.taskMaxCalls})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#534b60]">Est. platform credits</span>
                  <span className="font-bold text-[#5c32a6]">{previewCredits} cr</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#534b60]">Est. BYOK / Team spend</span>
                  <span className="font-bold text-[#20182d]">₹{previewCostInr.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={activeTask?.status === "running"}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13.5px] font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Play className="size-4 fill-current" />
              Start Multi-AI Task
            </button>
          </div>
        </form>
      </section>

      {/* Active Task Pipeline & Controls */}
      {activeTask && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Stage List */}
          <section className="lg:col-span-5 flex flex-col gap-3 rounded-[24px] border border-[#e2dbee] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dbee] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                  Workflow Stages
                </p>
                <h2 className="text-[16px] font-bold text-[#20182d]">{activeTask.teamName}</h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(activeTask.status === "running" || activeTask.status === "paused") && (
                  <button
                    type="button"
                    onClick={handlePauseOrResume}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12px] font-bold text-[#20182d]"
                  >
                    <Pause className="size-3" />
                    {activeTask.status === "paused" ? "Resume" : "Pause"}
                  </button>
                )}
                {activeTask.status === "partial_failure" && (
                  <button
                    type="button"
                    onClick={handleRetryFailed}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-[12px] font-bold text-white"
                  >
                    <RotateCcw className="size-3" />
                    Retry Failed Stage
                  </button>
                )}
                {activeTask.status === "running" && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-bold text-rose-700"
                  >
                    <XCircle className="size-3" />
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {activeTask.stages.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStageId(st.id)}
                  className={`rounded-[16px] border p-3.5 text-left transition-colors ${
                    selectedStage?.id === st.id
                      ? "border-[#5c32a6] bg-[#eee7fb]/60"
                      : "border-[#e2dbee] bg-[#f9f8fc] hover:bg-[#eee7fb]/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#5c32a6]">
                      {idx + 1}. {st.role}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${stageBadge(
                        st.status,
                      )}`}
                    >
                      {st.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] font-bold text-[#20182d]">{st.title}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#534b60]">
                    <span>{st.modelRef}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${credentialBadgeClasses(
                        st.accessSource,
                      )}`}
                    >
                      {credentialLabel(st.accessSource)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Stage Output + Final Combined Synthesis */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            {selectedStage && (
              <div className="rounded-[24px] border border-[#e2dbee] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dbee] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                      Stage Output · {selectedStage.role}
                    </p>
                    <h3 className="text-[17px] font-bold text-[#20182d]">{selectedStage.title}</h3>
                  </div>
                  <div className="flex items-center gap-3 text-[12px] text-[#534b60]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {selectedStage.durationMs ? `${selectedStage.durationMs}ms` : "—"}
                    </span>
                    <span className="font-bold text-[#20182d]">{selectedStage.tokens} tok</span>
                  </div>
                </div>

                <div className="mt-3 min-h-[120px] whitespace-pre-wrap text-[14px] leading-[22px] text-[#20182d]">
                  {selectedStage.output || "Waiting for stage execution..."}
                </div>
              </div>
            )}

            {/* Final Combined Result & Transparent Task Report */}
            <div className="rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#5c32a6]">
                  {activeTask.status === "completed" ? (
                    <CheckCircle2 className="size-5 text-emerald-700" />
                  ) : activeTask.status === "partial_failure" ? (
                    <AlertTriangle className="size-5 text-amber-700" />
                  ) : (
                    <GitBranch className="size-5" />
                  )}
                  <h3 className="text-[17px] font-bold text-[#20182d]">
                    Final Synthesis & Transparent Task Report
                  </h3>
                </div>
                <span className="text-[12px] font-bold text-[#5c32a6]">
                  Actual: {activeTask.actualCredits} cr · ₹{activeTask.actualCostInr.toFixed(2)}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-[14px] leading-[22px] text-[#20182d]">
                {activeTask.finalSynthesis ||
                  "Synthesis will appear once all upstream stages complete."}
              </p>

              {activeTask.caveats.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-[#d8cceb] pt-3 text-[12.5px] text-[#534b60]">
                  {activeTask.caveats.map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
