import { useEffect, useRef, useState } from "react";
import { EyeOff, Eye, Play, Gavel, ShieldCheck, CheckCircle2 } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import GlowBorderCard from "../components/GlowBorderCard";
import type {
  AccessSource,
  CouncilCandidate,
  CouncilDecision,
  EvaluationScores,
} from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
} from "../utils/format";

const DEFAULT_SCORES: EvaluationScores = {
  correctness: 4,
  completeness: 4,
  clarity: 4,
  relevance: 5,
  instructionFollowing: 4,
};

export default function CouncilView() {
  const {
    activeWorkspace,
    permittedModels,
    councilSeedPrompt,
    recordCreditLifecycle,
  } = useWorkspace();

  const [prompt, setPrompt] = useState(councilSeedPrompt);
  const [contextText, setContextText] = useState(
    "Launching MVP in India first; prioritise clarity on billing attribution and workspace isolation.",
  );
  const [evalStyle, setEvalStyle] = useState("Technical Accuracy & Clarity");
  const [blindReview, setBlindReview] = useState(true);
  const [modelARef, setModelARef] = useState(
    permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
  );
  const [modelBRef, setModelBRef] = useState(
    permittedModels[1]?.modelRef ?? permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
  );
  const [runJudgeStage, setRunJudgeStage] = useState(true);
  const [runFinalReviewer, setRunFinalReviewer] = useState(true);

  const [candidates, setCandidates] = useState<[CouncilCandidate, CouncilCandidate] | null>(
    null,
  );
  const [decision, setDecision] = useState<CouncilDecision>(null);
  const [judgeNotes, setJudgeNotes] = useState<string | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setPrompt(councilSeedPrompt);
  }, [councilSeedPrompt]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  function resolveSourceForModel(): AccessSource {
    return activeWorkspace.type === "team" ? "team_byok" : "platform";
  }

  function startComparison() {
    if (!prompt.trim() || isRunning) return;
    setDecision(null);
    setJudgeNotes(null);
    setReviewerNotes(null);
    setIsRunning(true);

    const specA = permittedModels.find((m) => m.modelRef === modelARef) ?? permittedModels[0];
    const specB =
      permittedModels.find((m) => m.modelRef === modelBRef) ??
      permittedModels[1] ??
      permittedModels[0];
    const srcA = resolveSourceForModel();
    const srcB: AccessSource = "platform";

    const fullA = generateSimulatedAnswer(
      prompt,
      specA.name,
      srcA,
      activeWorkspace.name,
      "Candidate A",
    );
    const fullB = generateSimulatedAnswer(
      `${prompt} (${evalStyle})`,
      specB.name,
      srcB,
      activeWorkspace.name,
      "Candidate B",
    );

    const initA: CouncilCandidate = {
      slot: "A",
      modelRef: specA.modelRef,
      modelName: specA.name,
      providerName: specA.providerName,
      accessSource: srcA,
      status: "streaming",
      output: "",
      tokens: 0,
      creditsUsed: srcA === "platform" ? specA.creditCostPer1k : 0,
      costInr: srcA === "platform" ? 0 : 0.29,
      scores: { ...DEFAULT_SCORES },
    };

    const initB: CouncilCandidate = {
      slot: "B",
      modelRef: specB.modelRef,
      modelName: specB.name,
      providerName: specB.providerName,
      accessSource: srcB,
      status: "streaming",
      output: "",
      tokens: 0,
      creditsUsed: specB.creditCostPer1k,
      costInr: 0,
      scores: { ...DEFAULT_SCORES, completeness: 5 },
    };

    setCandidates([initA, initB]);

    let tick = 0;
    timerRef.current = window.setInterval(() => {
      tick += 14;
      const doneA = tick >= fullA.length;
      const doneB = tick >= fullB.length;

      setCandidates([
        {
          ...initA,
          output: fullA.slice(0, tick),
          status: doneA ? "completed" : "streaming",
          tokens: Math.min(340, Math.round(tick / 2)),
        },
        {
          ...initB,
          output: fullB.slice(0, tick),
          status: doneB ? "completed" : "streaming",
          tokens: Math.min(370, Math.round(tick / 2)),
        },
      ]);

      if (doneA && doneB) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setIsRunning(false);

        recordCreditLifecycle({
          modelRef: specA.modelRef,
          accessSource: srcA,
          reservedCredits: initA.creditsUsed + 2,
          actualCredits: initA.creditsUsed,
          tokens: 340,
          estimatedCostInr: initA.costInr,
          latencyMs: 960,
          reference: "AI Council Model A",
        });

        recordCreditLifecycle({
          modelRef: specB.modelRef,
          accessSource: srcB,
          reservedCredits: initB.creditsUsed + 2,
          actualCredits: initB.creditsUsed,
          tokens: 370,
          estimatedCostInr: 0,
          latencyMs: 1090,
          reference: "AI Council Model B",
        });
      }
    }, 28);
  }

  function handleDecision(choice: CouncilDecision) {
    setDecision(choice);
    if (!candidates) return;

    if ((choice === "judge" || runJudgeStage) && !judgeNotes) {
      setJudgeNotes(
        `Judge Assessment (${evalStyle}): Both candidates preserve workspace credential isolation. ${
          choice === "A" ? "Model A" : "Model B"
        } provided stronger concrete guardrails for atomic credit reservation and explicit payer consent. Caveat: verify upstream provider RPM caps under concurrent load.`,
      );
    }
    if (runFinalReviewer && !reviewerNotes) {
      setReviewerNotes(
        "Final Reviewer Check: Zero unsupported claims detected. Pricing wording avoids 'unlimited AI' and keeps provider invoices as source of truth.",
      );
    }
  }

  function updateScore(slot: 0 | 1, field: keyof EvaluationScores, value: number) {
    if (!candidates) return;
    const copy: [CouncilCandidate, CouncilCandidate] = [
      { ...candidates[0], scores: { ...candidates[0].scores } },
      { ...candidates[1], scores: { ...candidates[1].scores } },
    ];
    copy[slot].scores[field] = value;
    setCandidates(copy);
  }

  const revealNames = !blindReview || decision !== null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Prompt Panel */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
              02 / AI COUNCIL
            </p>
            <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
              Two-Model Comparison & Judge Review
            </h1>
            <p className="mt-1 text-[14px] text-[#534b60]">
              Run two models in parallel, score blindly across five dimensions, and invoke a Judge
              + Final Reviewer pass.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBlindReview((b) => !b)}
            className={`inline-flex items-center gap-2 rounded-[100px] border px-4 py-2 text-[13px] font-bold transition-colors ${
              blindReview
                ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
                : "border-[#e2dbee] bg-[#f9f8fc] text-[#534b60]"
            }`}
          >
            {blindReview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            Blind Review: {blindReview ? "ON" : "OFF"}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#534b60]">
              Editable Prompt
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1.5 w-full rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3 text-[14px] text-[#20182d] focus:border-[#8b5cf6] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#534b60]">
              Workspace Context & Evaluation Style
            </label>
            <textarea
              rows={2}
              value={contextText}
              onChange={(e) => setContextText(e.target.value)}
              className="mt-1.5 w-full rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3 text-[13px] text-[#20182d] focus:border-[#8b5cf6] focus:outline-none"
            />
            <select
              value={evalStyle}
              onChange={(e) => setEvalStyle(e.target.value)}
              className="mt-2 w-full rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#20182d]"
            >
              <option>Technical Accuracy & Clarity</option>
              <option>Concise Executive Brief</option>
              <option>Security & Compliance Rigour</option>
              <option>Creative Product Copy</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2dbee] pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Model A"
              value={modelARef}
              onChange={(e) => setModelARef(e.target.value)}
              className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3.5 py-2 text-[13px] font-bold text-[#20182d]"
            >
              {permittedModels.map((m) => (
                <option key={m.modelRef} value={m.modelRef}>
                  Model A: {m.providerName} · {m.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Model B"
              value={modelBRef}
              onChange={(e) => setModelBRef(e.target.value)}
              className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3.5 py-2 text-[13px] font-bold text-[#20182d]"
            >
              {permittedModels.map((m) => (
                <option key={m.modelRef} value={m.modelRef}>
                  Model B: {m.providerName} · {m.name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#534b60]">
              <input
                type="checkbox"
                checked={runJudgeStage}
                onChange={(e) => setRunJudgeStage(e.target.checked)}
                className="accent-[#5c32a6]"
              />
              Judge stage
            </label>
            <label className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#534b60]">
              <input
                type="checkbox"
                checked={runFinalReviewer}
                onChange={(e) => setRunFinalReviewer(e.target.checked)}
                className="accent-[#5c32a6]"
              />
              Final reviewer
            </label>
          </div>

          <button
            type="button"
            onClick={startComparison}
            disabled={isRunning || !prompt.trim()}
            className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Play className="size-4 fill-current" />
            {isRunning ? "Running parallel models..." : "Run AI Council"}
          </button>
        </div>
      </section>

      {/* Two-Model Cards Side by Side */}
      {candidates && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {candidates.map((cand, idx) => (
            <GlowBorderCard
              key={cand.slot}
              gradient={
                idx === 0
                  ? "conic-gradient(from 0deg, #5c32a6, #8b5cf6, #38bdf8, #5c32a6)"
                  : "conic-gradient(from 180deg, #145aaf, #34d399, #8b5cf6, #145aaf)"
              }
              innerClassName="bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dbee] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                      Candidate {cand.slot}
                    </p>
                    <h2 className="text-[18px] font-bold text-[#20182d]">
                      {revealNames ? `${cand.providerName} · ${cand.modelName}` : "Blind Candidate (Hidden)"}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${credentialBadgeClasses(
                        cand.accessSource,
                      )}`}
                    >
                      {credentialLabel(cand.accessSource)}
                    </span>
                    <span className="rounded-full bg-[#f0ebf8] px-2.5 py-0.5 text-[11px] font-bold text-[#5c32a6]">
                      {cand.status}
                    </span>
                  </div>
                </div>

                <div className="mt-3 min-h-[160px] whitespace-pre-wrap text-[14px] leading-[22px] text-[#20182d]">
                  {cand.output}
                </div>
              </div>

              {/* 5 Evaluation Dimensions */}
              <div className="border-t border-[#e2dbee] pt-3">
                <div className="flex items-center justify-between text-[12px] text-[#534b60]">
                  <span>
                    Usage: <strong className="text-[#20182d]">{cand.tokens} tok</strong> ·{" "}
                    {cand.accessSource === "platform"
                      ? `${cand.creditsUsed} cr`
                      : `₹${cand.costInr.toFixed(2)}`}
                  </span>
                  <span className="font-bold text-[#5c32a6]">Score 1–5</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      ["correctness", "Correctness"],
                      ["completeness", "Completeness"],
                      ["clarity", "Clarity"],
                      ["relevance", "Relevance"],
                      ["instructionFollowing", "Instructions"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between rounded-[12px] border border-[#e2dbee] bg-[#f9f8fc] px-2.5 py-1.5 text-[11.5px]"
                    >
                      <span className="text-[#534b60]">{label}</span>
                      <select
                        value={cand.scores[key]}
                        onChange={(e) =>
                          updateScore(idx as 0 | 1, key, Number(e.target.value))
                        }
                        className="bg-transparent font-bold text-[#5c32a6] focus:outline-none"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            </GlowBorderCard>
          ))}
        </div>
      )}

      {/* Decision Area + Judge + Final Reviewer */}
      {candidates && !isRunning && (
        <section className="rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[1.5px] text-[#5c32a6]">
                Decision & Synthesis
              </p>
              <h3 className="text-[20px] font-bold text-[#20182d]">
                Select preferred answer or invoke Judge
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "A", label: "A Preferred" },
                  { id: "B", label: "B Preferred" },
                  { id: "tie", label: "Tie" },
                  { id: "judge", label: "Needs a Judge" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleDecision(btn.id)}
                  className={`rounded-[100px] border px-4 py-2 text-[13px] font-bold transition-colors ${
                    decision === btn.id
                      ? "border-[#5c32a6] bg-[#5c32a6] text-white"
                      : "border-[#d8cceb] bg-white text-[#20182d] hover:bg-[#eee7fb]"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {decision && (
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {judgeNotes && (
                <div className="rounded-[18px] border border-[#e2dbee] bg-white p-4">
                  <div className="flex items-center gap-2 text-[#5c32a6]">
                    <Gavel className="size-4" />
                    <span className="text-[12px] font-bold uppercase tracking-[1.3px]">
                      Judge Card
                    </span>
                  </div>
                  <p className="mt-2 text-[13.5px] leading-[21px] text-[#20182d]">{judgeNotes}</p>
                </div>
              )}
              {reviewerNotes && (
                <div className="rounded-[18px] border border-[#e2dbee] bg-white p-4">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <ShieldCheck className="size-4" />
                    <span className="text-[12px] font-bold uppercase tracking-[1.3px]">
                      Final Reviewer Pass
                    </span>
                  </div>
                  <p className="mt-2 text-[13.5px] leading-[21px] text-[#20182d]">
                    {reviewerNotes}
                  </p>
                </div>
              )}
              <div className="lg:col-span-2 rounded-[18px] border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-900">
                    <CheckCircle2 className="size-4" />
                    Final Decision Recorded:{" "}
                    {decision === "A"
                      ? `${candidates[0].modelName} (A)`
                      : decision === "B"
                        ? `${candidates[1].modelName} (B)`
                        : decision === "tie"
                          ? "Tie"
                          : "Judge Resolved"}
                  </span>
                  <span className="text-[12px] font-bold text-emerald-800">
                    Total Run:{" "}
                    {candidates[0].creditsUsed + candidates[1].creditsUsed} cr · ₹
                    {(candidates[0].costInr + candidates[1].costInr).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
