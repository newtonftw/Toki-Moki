import { useEffect, useMemo, useRef, useState } from "react";
import {
  EyeOff,
  Eye,
  Play,
  Square,
  Sparkles,
  Clock,
  Gauge,
  AlertTriangle,
  Wand2,
  Send,
  Gavel,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import GlowBorderCard from "../components/GlowBorderCard";
import FigmaShareBar from "../components/FigmaShareBar";
import type {
  AccessSource,
  CouncilCandidate,
  CouncilDecision,
  CouncilSynthesizerResult,
  EvaluationScores,
  SharedComment,
} from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
  nowTimeLabel,
} from "../utils/format";

const DEFAULT_SCORES: EvaluationScores = {
  correctness: 4,
  completeness: 4,
  clarity: 4,
  relevance: 5,
  instructionFollowing: 4,
};

interface ModelCSentPrompt {
  id: string;
  round: number;
  senderModel: string;
  target: "Worker A" | "Worker B" | "Both Workers (A & B)";
  purpose: string;
  promptText: string;
  timestamp: string;
  status: "Sent to Workers" | "Queued for Re-run";
}

export default function CouncilView() {
  const {
    activeWorkspace,
    permittedModels,
    connections,
    councilSeedPrompt,
    recordCreditLifecycle,
    limitPolicy,
    setActiveNav,
    createNewConversation,
  } = useWorkspace();

  const [prompt, setPrompt] = useState(councilSeedPrompt);
  const [contextText, setContextText] = useState(
    "Launching MVP in India first; prioritise clarity on billing attribution and workspace isolation.",
  );
  const [evalStyle, setEvalStyle] = useState("Technical Accuracy & Clarity");
  const [blindReview, setBlindReview] = useState(true);

  // 3 Models: A & B work on prompt; Model C synthesizes + writes a better prompt from A & B
  const [modelARef, setModelARef] = useState(
    permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
  );
  const [sourceA, setSourceA] = useState<AccessSource>("platform");
  const [modelBRef, setModelBRef] = useState(
    permittedModels[1]?.modelRef ?? permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
  );
  const [sourceB, setSourceB] = useState<AccessSource>("platform");
  const [modelCRef, setModelCRef] = useState(
    permittedModels[2]?.modelRef ?? permittedModels[0]?.modelRef ?? "google:gemini-2.5-pro",
  );
  const [sourceC, setSourceC] = useState<AccessSource>("platform");

  // Time limit & All AI credit limits
  const [timeLimitSec, setTimeLimitSec] = useState<number>(30);
  const [secondsLeft, setSecondsLeft] = useState<number>(30);
  const [councilCreditCap, setCouncilCreditCap] = useState<number>(15);
  const [simulateSlowModelB, setSimulateSlowModelB] = useState<boolean>(false);
  const [limitError, setLimitError] = useState<string | null>(null);

  const [candidates, setCandidates] = useState<[CouncilCandidate, CouncilCandidate] | null>(
    null,
  );
  const [modelCResult, setModelCResult] = useState<CouncilSynthesizerResult | null>(null);
  const [decision, setDecision] = useState<CouncilDecision>(null);
  const [runFinalReviewer, setRunFinalReviewer] = useState(true);
  const [reviewerNotes, setReviewerNotes] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [roundNumber, setRoundNumber] = useState(1);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [sentPromptsLog, setSentPromptsLog] = useState<ModelCSentPrompt[]>([
    {
      id: "mc-seed-1",
      round: 1,
      senderModel: "google:gemini-2.5-pro",
      target: "Worker A",
      purpose: "Tighten Postgres ledger concurrency & row-level locking explanation",
      promptText:
        "Refine your answer to show exact SQL transaction isolation for reserving 6-hour platform credits before streaming starts.",
      timestamp: "03:42 AM",
      status: "Sent to Workers",
    },
    {
      id: "mc-seed-2",
      round: 1,
      senderModel: "google:gemini-2.5-pro",
      target: "Worker B",
      purpose: "Address provider RPM/TPM rate-limit vs platform quota separation",
      promptText:
        "Expand your response with a fallback decision check ensuring personal BYOK keys are never used silently when platform credits run out.",
      timestamp: "03:42 AM",
      status: "Sent to Workers",
    },
  ]);

  // Figma-style comments & versions
  const [comments, setComments] = useState<SharedComment[]>([
    {
      id: "cc-1",
      author: "Riya Sharma",
      initials: "RS",
      color: "#0ea5e9",
      target: "Model C (Better Prompt)",
      text: "Try tightening the prompt to ask for explicit Postgres ledger isolation tests.",
      time: "12m ago",
      resolved: false,
    },
  ]);
  const [versions, setVersions] = useState<
    Array<{ id: string; label: string; time: string; author: string; promptText: string }>
  >([
    {
      id: "v-1",
      label: "v1 · Initial Council prompt",
      time: "25m ago",
      author: "Indrajeet Kumar",
      promptText: councilSeedPrompt,
    },
  ]);

  const streamTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const allowedSources: AccessSource[] = useMemo(() => {
    const base: AccessSource[] = ["platform"];
    if (connections.some((c) => c.status === "valid")) {
      base.push(activeWorkspace.type === "personal" ? "personal_byok" : "team_byok");
    }
    return base;
  }, [activeWorkspace.type, connections]);

  useEffect(() => {
    setPrompt(councilSeedPrompt);
  }, [councilSeedPrompt]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
    };
  }, []);

  const specA = permittedModels.find((m) => m.modelRef === modelARef) ?? permittedModels[0];
  const specB =
    permittedModels.find((m) => m.modelRef === modelBRef) ??
    permittedModels[1] ??
    permittedModels[0];
  const specC =
    permittedModels.find((m) => m.modelRef === modelCRef) ??
    permittedModels[2] ??
    permittedModels[0];

  const estCreditsA = sourceA === "platform" ? (specA?.creditCostPer1k ?? 3) : 0;
  const estCreditsB = sourceB === "platform" ? (specB?.creditCostPer1k ?? 3) : 0;
  const estCreditsC = sourceC === "platform" ? (specC?.creditCostPer1k ?? 3) : 0;
  const totalEstCredits = estCreditsA + estCreditsB + estCreditsC;
  const totalEstInr =
    (sourceA === "platform" ? 0 : 0.25) +
    (sourceB === "platform" ? 0 : 0.25) +
    (sourceC === "platform" ? 0 : 0.22);

  function clearTimers() {
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }

  function stopRun(timedOut = false) {
    clearTimers();
    setIsRunning(false);
    setCandidates((prev) =>
      prev
        ? [
            prev[0].status === "streaming"
              ? { ...prev[0], status: timedOut ? "timed_out" : "completed" }
              : prev[0],
            prev[1].status === "streaming"
              ? { ...prev[1], status: timedOut ? "timed_out" : "completed" }
              : prev[1],
          ]
        : null,
    );
    setModelCResult((prev) =>
      prev && prev.status === "streaming"
        ? { ...prev, status: timedOut ? "timed_out" : "completed" }
        : prev,
    );
    if (timedOut) {
      setLimitError(
        `Time limit (${timeLimitSec}s) reached. Partial outputs preserved and only completed tokens were metered.`,
      );
    }
  }

  function runCouncilWithPrompt(promptToRun: string) {
    if (!promptToRun.trim() || isRunning) return;

    // Enforce all AI credit limits before running!
    if (totalEstCredits > councilCreditCap) {
      setLimitError(
        `Estimated 3-model cost (${totalEstCredits} cr) exceeds your Council Credit Limit (${councilCreditCap} cr). Raise the Council limit or switch a model to BYOK.`,
      );
      return;
    }
    if (totalEstCredits > activeWorkspace.platformCreditsRemaining) {
      setLimitError(
        `Insufficient six-hour platform credits (${activeWorkspace.platformCreditsRemaining} cr remaining, ${totalEstCredits} cr required). Switch a model to BYOK or refresh credits.`,
      );
      return;
    }
    if (limitPolicy.taskMaxCalls < 3) {
      setLimitError("Workspace policy requires at least 3 model calls for 3-model AI Council.");
      return;
    }

    setLimitError(null);
    setDecision(null);
    setReviewerNotes(null);
    setIsRunning(true);
    setSecondsLeft(timeLimitSec);

    const fullA = generateSimulatedAnswer(
      promptToRun,
      specA.name,
      sourceA,
      activeWorkspace.name,
      "Worker Model A",
    );
    const fullB = generateSimulatedAnswer(
      `${promptToRun} (${evalStyle})`,
      specB.name,
      sourceB,
      activeWorkspace.name,
      "Worker Model B",
    );

    const betterPromptText = `${promptToRun.trim()}\n\nConstraints refined by ${specC.name} from Model A & Model B:\n1. Separate platform 6-hour credit ledger rows (reserve/debit/release) from upstream provider RPM/TPM limits.\n2. Specify exact workspace isolation rules (${activeWorkspace.name} scope) and require explicit consent on any payer change.\n3. Return concrete acceptance checks, edge cases, and estimated token budget.`;

    const synthAnswer = `[3rd Model Synthesis · ${specC.name}]\n• Strongest overlap between Model A (${specA.name}) and Model B (${specB.name}): strict workspace data scoping + atomic credit reservation before streaming.\n• Missing gap caught by ${specC.name}: neither worker explicitly bounded retry attempts on partial 429 failures. Cap fallback to 1 bounded attempt.\n• Action: Use the refined prompt below to re-run or continue in Chat.`;

    const initA: CouncilCandidate = {
      slot: "A",
      modelRef: specA.modelRef,
      modelName: specA.name,
      providerName: specA.providerName,
      accessSource: sourceA,
      status: "streaming",
      output: "",
      tokens: 0,
      creditsUsed: estCreditsA,
      costInr: sourceA === "platform" ? 0 : 0.25,
      scores: { ...DEFAULT_SCORES },
    };

    const initB: CouncilCandidate = {
      slot: "B",
      modelRef: specB.modelRef,
      modelName: specB.name,
      providerName: specB.providerName,
      accessSource: sourceB,
      status: "streaming",
      output: "",
      tokens: 0,
      creditsUsed: estCreditsB,
      costInr: sourceB === "platform" ? 0 : 0.25,
      scores: { ...DEFAULT_SCORES, completeness: 5 },
    };

    setCandidates([initA, initB]);
    setModelCResult({
      modelRef: specC.modelRef,
      modelName: specC.name,
      providerName: specC.providerName,
      accessSource: sourceC,
      status: "idle",
      synthesizedAnswer: "",
      betterPrompt: "",
      rationale: "",
      tokens: 0,
      creditsUsed: estCreditsC,
      costInr: sourceC === "platform" ? 0 : 0.22,
    });

    // Countdown timer enforcing timeLimitSec
    let remaining = timeLimitSec;
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      setSecondsLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        stopRun(true);
      }
    }, 1000);

    let tick = 0;
    let modelCStarted = false;
    let cTick = 0;

    streamTimerRef.current = window.setInterval(() => {
      tick += 16;
      const bProgress = simulateSlowModelB ? Math.floor(tick * 0.14) : tick;
      const doneA = tick >= fullA.length;
      const doneB = bProgress >= fullB.length;

      setCandidates([
        {
          ...initA,
          output: fullA.slice(0, tick),
          status: doneA ? "completed" : "streaming",
          tokens: Math.min(340, Math.round(tick / 2)),
        },
        {
          ...initB,
          output: fullB.slice(0, bProgress),
          status: doneB ? "completed" : "streaming",
          tokens: Math.min(360, Math.round(bProgress / 2)),
        },
      ]);

      // Start Model C once both A & B finish
      if (doneA && doneB) {
        if (!modelCStarted) {
          modelCStarted = true;
        }
        cTick += 18;
        const doneC = cTick >= synthAnswer.length;

        setModelCResult({
          modelRef: specC.modelRef,
          modelName: specC.name,
          providerName: specC.providerName,
          accessSource: sourceC,
          status: doneC ? "completed" : "streaming",
          synthesizedAnswer: synthAnswer.slice(0, cTick),
          betterPrompt: doneC ? betterPromptText : "Crafting better prompt from Model A & B answers...",
          rationale: doneC
            ? `Model C (${specC.name}) inspected both worker outputs and tightened missing constraints into a sharper prompt.`
            : "",
          tokens: Math.min(310, Math.round(cTick / 2)),
          creditsUsed: estCreditsC,
          costInr: sourceC === "platform" ? 0 : 0.22,
        });

        if (doneC) {
          clearTimers();
          setIsRunning(false);

          const ts = nowTimeLabel();
          const currentRound = roundNumber;
          setRoundNumber((r) => r + 1);

          // Log every prompt dispatched by the 3rd model (Model C) to improve the answer
          const promptForA = `Round ${currentRound} · Model C → ${specA.name}: Your previous draft covered workspace isolation well, but omit no edge cases—specify atomic credit reservation + unused release on early stream stop.`;
          const promptForB = `Round ${currentRound} · Model C → ${specB.name}: Cross-check ${specA.name}'s proposal for missing 429 fallback rules and confirm provider invoice attribution stays separate.`;

          setSentPromptsLog((prev) => [
            {
              id: `mc-${Date.now()}-master`,
              round: currentRound,
              senderModel: specC.modelRef,
              target: "Both Workers (A & B)",
              purpose: "Master refined prompt synthesized from A & B answers",
              promptText: betterPromptText,
              timestamp: ts,
              status: "Queued for Re-run",
            },
            {
              id: `mc-${Date.now()}-a`,
              round: currentRound,
              senderModel: specC.modelRef,
              target: "Worker A",
              purpose: "Follow-up prompt to close ledger/stream cancellation gap",
              promptText: promptForA,
              timestamp: ts,
              status: "Sent to Workers",
            },
            {
              id: `mc-${Date.now()}-b`,
              round: currentRound,
              senderModel: specC.modelRef,
              target: "Worker B",
              purpose: "Follow-up prompt to verify fallback & payer consent",
              promptText: promptForB,
              timestamp: ts,
              status: "Sent to Workers",
            },
            ...prev,
          ]);

          // Record all 3 models in the ledger & usage events
          recordCreditLifecycle({
            modelRef: specA.modelRef,
            accessSource: sourceA,
            reservedCredits: estCreditsA + 1,
            actualCredits: estCreditsA,
            tokens: 340,
            estimatedCostInr: initA.costInr,
            latencyMs: 920,
            reference: "AI Council Worker A",
          });
          recordCreditLifecycle({
            modelRef: specB.modelRef,
            accessSource: sourceB,
            reservedCredits: estCreditsB + 1,
            actualCredits: estCreditsB,
            tokens: 360,
            estimatedCostInr: initB.costInr,
            latencyMs: 1040,
            reference: "AI Council Worker B",
          });
          recordCreditLifecycle({
            modelRef: specC.modelRef,
            accessSource: sourceC,
            reservedCredits: estCreditsC + 1,
            actualCredits: estCreditsC,
            tokens: 310,
            estimatedCostInr: sourceC === "platform" ? 0 : 0.22,
            latencyMs: 880,
            reference: "AI Council Model C (Synthesizer & Better Prompt)",
          });

          if (runFinalReviewer) {
            setReviewerNotes(
              "Final Reviewer Check: All 3 models respected workspace isolation and credit caps. No unsupported claims found.",
            );
          }

          setVersions((prev) => [
            {
              id: `v-${Date.now()}`,
              label: `v${prev.length + 1} · 3-model run (${totalEstCredits} cr)`,
              time: nowTimeLabel(),
              author: "Indrajeet Kumar",
              promptText: promptToRun,
            },
            ...prev,
          ]);
        }
      }
    }, 35);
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

  const revealNames = !blindReview || decision !== null || modelCResult?.status === "completed";

  return (
    <div className="flex flex-col gap-5">
      {/* Figma-Style Multiplayer Shared Bar */}
      <FigmaShareBar
        resourceTitle="AI Council · 3-Model Canvas"
        comments={comments}
        onAddComment={(target, text) =>
          setComments((prev) => [
            {
              id: `cc-${Date.now()}`,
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
        versions={versions}
        onRestoreVersion={(id) => {
          const found = versions.find((v) => v.id === id);
          if (found) setPrompt(found.promptText);
        }}
      />

      {/* Council Header, 3-Model Config, Timer & Credit Limits */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
              02 / AI COUNCIL (3 MODELS)
            </p>
            <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
              Two Workers + Third Prompt-Refiner & Synthesizer
            </h1>
            <p className="mt-1 text-[14px] text-[#534b60]">
              Models A & B answer in parallel. Model C reviews both answers, synthesizes the best
              response, and generates a <strong>better prompt</strong> you can re-run immediately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBlindReview((b) => !b)}
              className={`inline-flex items-center gap-2 rounded-[100px] border px-4 py-2 text-[12.5px] font-bold transition-colors ${
                blindReview
                  ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
                  : "border-[#e2dbee] bg-[#f9f8fc] text-[#534b60]"
              }`}
            >
              {blindReview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              Blind Review: {blindReview ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {/* Time Limit & All-AI Credit Limits Bar */}
        <div className="mt-5 grid grid-cols-1 gap-3 rounded-[20px] border border-[#e2dbee] bg-[#f0ebf8]/75 p-4 md:grid-cols-3">
          {/* Settable Time Limit */}
          <div className="rounded-[14px] border border-[#e2dbee] bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                <Clock className="size-3.5" />
                Council Time Limit
              </span>
              <span className="font-mono text-[12px] font-bold text-[#20182d]">
                {isRunning ? `${secondsLeft}s left` : `${timeLimitSec}s max`}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <select
                aria-label="Council time limit in seconds"
                value={timeLimitSec}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTimeLimitSec(val);
                  setSecondsLeft(val);
                }}
                disabled={isRunning}
                className="flex-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px] font-bold text-[#20182d]"
              >
                <option value={5}>5 seconds (strict)</option>
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>60 seconds</option>
                <option value={90}>90 seconds</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#534b60]">
                <input
                  type="checkbox"
                  checked={simulateSlowModelB}
                  onChange={(e) => setSimulateSlowModelB(e.target.checked)}
                  className="accent-[#5c32a6]"
                />
                Slow B
              </label>
            </div>
          </div>

          {/* Council Credit Cap */}
          <div className="rounded-[14px] border border-[#e2dbee] bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                <Gauge className="size-3.5" />
                Council Credit Cap
              </span>
              <span
                className={`text-[12px] font-bold ${
                  totalEstCredits > councilCreditCap ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                Est: {totalEstCredits} / {councilCreditCap} cr
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                aria-label="Council credit cap"
                type="number"
                min={1}
                max={200}
                value={councilCreditCap}
                onChange={(e) => setCouncilCreditCap(Number(e.target.value) || 1)}
                disabled={isRunning}
                className="w-24 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px] font-bold text-[#20182d]"
              />
              <span className="text-[11.5px] text-[#534b60]">
                Balance: <strong>{activeWorkspace.platformCreditsRemaining} cr</strong>
              </span>
            </div>
          </div>

          {/* All Workspace Limits Summary */}
          <div className="rounded-[14px] border border-[#e2dbee] bg-white p-3 text-[12px]">
            <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
              Active AI Limits ({activeWorkspace.name})
            </p>
            <div className="mt-1.5 space-y-0.5 text-[#534b60]">
              <p>
                Max output: <strong className="text-[#20182d]">{limitPolicy.maxOutputTokens} tok</strong>{" "}
                · Max calls: <strong className="text-[#20182d]">{limitPolicy.taskMaxCalls}</strong>
              </p>
              <p>
                3-Model Breakdown:{" "}
                <strong className="text-[#20182d]">
                  {estCreditsA}+{estCreditsB}+{estCreditsC} cr
                </strong>{" "}
                · BYOK: <strong className="text-[#20182d]">₹{totalEstInr.toFixed(2)}</strong>
              </p>
            </div>
          </div>
        </div>

        {limitError && (
          <div className="mt-4 flex items-center gap-2.5 rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-medium text-amber-900">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{limitError}</span>
          </div>
        )}

        {/* Prompt + Context */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#534b60]">
              Prompt for Model A & Model B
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
              Context & Evaluation Style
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

        {/* 3 Model Selectors + Run/Stop Button */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#e2dbee] pt-4 md:grid-cols-3">
          {[
            {
              label: "Model A (Worker 1)",
              refVal: modelARef,
              setRef: setModelARef,
              srcVal: sourceA,
              setSrc: setSourceA,
            },
            {
              label: "Model B (Worker 2)",
              refVal: modelBRef,
              setRef: setModelBRef,
              srcVal: sourceB,
              setSrc: setSourceB,
            },
            {
              label: "Model C (Synthesizer + Better Prompt)",
              refVal: modelCRef,
              setRef: setModelCRef,
              srcVal: sourceC,
              setSrc: setSourceC,
            },
          ].map((slot) => (
            <div
              key={slot.label}
              className="flex flex-col gap-1.5 rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3"
            >
              <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                {slot.label}
              </span>
              <select
                value={slot.refVal}
                onChange={(e) => slot.setRef(e.target.value)}
                disabled={isRunning}
                className="rounded-full border border-[#e2dbee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#20182d]"
              >
                {permittedModels.map((m) => (
                  <option key={m.modelRef} value={m.modelRef}>
                    {m.providerName} · {m.name} ({m.creditCostPer1k} cr)
                  </option>
                ))}
              </select>
              <select
                value={slot.srcVal}
                onChange={(e) => slot.setSrc(e.target.value as AccessSource)}
                disabled={isRunning}
                className="rounded-full border border-[#e2dbee] bg-white px-3 py-1 text-[11.5px] font-bold text-[#5c32a6]"
              >
                {allowedSources.map((s) => (
                  <option key={s} value={s}>
                    {credentialLabel(s)}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#534b60]">
            <input
              type="checkbox"
              checked={runFinalReviewer}
              onChange={(e) => setRunFinalReviewer(e.target.checked)}
              className="accent-[#5c32a6]"
            />
            Run final reviewer compliance check
          </label>

          {isRunning ? (
            <button
              type="button"
              onClick={() => stopRun(false)}
              className="inline-flex items-center gap-2 rounded-[100px] bg-rose-600 px-5 py-2.5 text-[13.5px] font-bold text-white"
            >
              <Square className="size-3.5 fill-current" />
              Stop ({secondsLeft}s left)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => runCouncilWithPrompt(prompt)}
              disabled={!prompt.trim()}
              className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-6 py-2.5 text-[13.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Play className="size-4 fill-current" />
              Run 3-Model AI Council
            </button>
          )}
        </div>
      </section>

      {/* Workers A & B Side by Side */}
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
                      Worker Model {cand.slot}
                    </p>
                    <h2 className="text-[18px] font-bold text-[#20182d]">
                      {revealNames
                        ? `${cand.providerName} · ${cand.modelName}`
                        : "Blind Candidate (Hidden)"}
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
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        cand.status === "timed_out"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-[#f0ebf8] text-[#5c32a6]"
                      }`}
                    >
                      {cand.status === "timed_out" ? "Timed out" : cand.status}
                    </span>
                  </div>
                </div>

                <div className="mt-3 min-h-[140px] whitespace-pre-wrap text-[14px] leading-[22px] text-[#20182d]">
                  {cand.output}
                </div>
              </div>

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
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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

      {/* Model C: 3rd Model Synthesis + Better Prompt Generator */}
      {modelCResult && modelCResult.status !== "idle" && (
        <section
          className="rounded-[24px] p-6 text-white shadow-[0_20px_48px_-14px_rgba(36,23,56,0.5)]"
          style={{
            backgroundImage:
              "linear-gradient(145.48deg, rgb(36, 23, 56) 0%, rgb(76, 39, 133) 100%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-2xl bg-white/15 text-[#e4d4ff]">
                <Wand2 className="size-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#e4d4ff]">
                  Model C · 3rd Model Synthesizer & Prompt Refiner
                </p>
                <h2 className="text-[18px] font-bold">
                  {modelCResult.providerName} · {modelCResult.modelName}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-bold">
                {credentialLabel(modelCResult.accessSource)}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 font-bold">
                {modelCResult.accessSource === "platform"
                  ? `${modelCResult.creditsUsed} cr`
                  : `₹${modelCResult.costInr.toFixed(2)}`}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Synthesized Answer */}
            <div className="rounded-[18px] border border-white/15 bg-white/[0.07] p-4">
              <div className="flex items-center gap-2 text-[#e4d4ff]">
                <Gavel className="size-4" />
                <span className="text-[12px] font-bold uppercase tracking-[1.3px]">
                  Combined Answer from A & B
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[13.5px] leading-[21px] text-white/95">
                {modelCResult.synthesizedAnswer}
              </p>
              {reviewerNotes && (
                <p className="mt-3 flex items-center gap-1.5 border-t border-white/15 pt-2.5 text-[12px] text-emerald-300">
                  <ShieldCheck className="size-4 shrink-0" />
                  {reviewerNotes}
                </p>
              )}
            </div>

            {/* Better Prompt Generated From Their Answers */}
            <div className="flex flex-col justify-between rounded-[18px] border border-[#c084fc]/40 bg-[#080810]/55 p-4">
              <div>
                <div className="flex items-center gap-2 text-[#38bdf8]">
                  <Sparkles className="size-4" />
                  <span className="text-[12px] font-bold uppercase tracking-[1.3px]">
                    Better Prompt (Generated from Model A & B Answers)
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={modelCResult.betterPrompt}
                  onChange={(e) =>
                    setModelCResult({ ...modelCResult, betterPrompt: e.target.value })
                  }
                  className="mt-2.5 w-full rounded-[14px] border border-white/15 bg-white/[0.06] p-3 text-[13px] leading-[19px] text-white focus:border-[#38bdf8] focus:outline-none"
                />
                {modelCResult.rationale && (
                  <p className="mt-1.5 text-[11.5px] text-white/70">{modelCResult.rationale}</p>
                )}
              </div>

              {modelCResult.status === "completed" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSentPromptsLog((prev) =>
                        prev.map((entry, i) =>
                          i === 0 && entry.status === "Queued for Re-run"
                            ? { ...entry, status: "Sent to Workers" }
                            : entry,
                        ),
                      );
                      setPrompt(modelCResult.betterPrompt);
                      runCouncilWithPrompt(modelCResult.betterPrompt);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-[#241738] hover:opacity-90"
                  >
                    <Play className="size-3.5 fill-current" />
                    Re-run Council with Better Prompt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      createNewConversation(modelCResult.betterPrompt);
                      setActiveNav("chat");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-white/20"
                  >
                    <Send className="size-3.5" />
                    Send to Chat
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Decision Controls */}
          {!isRunning && candidates && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-bold text-[#e4d4ff]">Final Preference:</span>
                {(
                  [
                    { id: "A", label: "A Preferred" },
                    { id: "B", label: "B Preferred" },
                    { id: "tie", label: "Tie" },
                    { id: "judge", label: "Use Model C Synthesis" },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setDecision(btn.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
                      decision === btn.id
                        ? "border-white bg-white text-[#241738]"
                        : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              {decision && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-emerald-300">
                  <CheckCircle2 className="size-4" />
                  Total 3-Model Run: {totalEstCredits} cr · ₹{totalEstInr.toFixed(2)}
                </span>
              )}
            </div>
          )}
        </section>
      )}

      {/* Persistent Log of Every Prompt Sent by the 3rd Model (Model C) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dbee] pb-3.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#5c32a6]">
              3rd Model Prompt Log · Complete Trace
            </p>
            <h2 className="mt-0.5 text-[20px] font-bold text-[#20182d]">
              Every Prompt Sent by 3rd Model ({specC?.name}) to Make the Answer Better
            </h2>
          </div>
          <span className="rounded-full bg-[#eee7fb] px-3 py-1 text-[12px] font-bold text-[#5c32a6]">
            {sentPromptsLog.length} prompts logged
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {sentPromptsLog.map((item) => (
            <div
              key={item.id}
              className="rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#5c32a6] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                    Round {item.round}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#20182d]">
                    {item.senderModel}
                    <ArrowRight className="size-3 text-[#5c32a6]" />
                    {item.target}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
                      item.status === "Sent to Workers"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-[#d8cceb] bg-[#eee7fb] text-[#5c32a6]"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <span className="text-[11.5px] font-medium text-[#534b60]">
                  {item.timestamp}
                </span>
              </div>

              <p className="mt-1.5 text-[12px] font-semibold text-[#5c32a6]">{item.purpose}</p>
              <pre className="mt-2 whitespace-pre-wrap rounded-[14px] border border-[#e2dbee] bg-white p-3 font-sans text-[13px] leading-[20px] text-[#20182d]">
                {item.promptText}
              </pre>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(item.promptText);
                    setCopiedPromptId(item.id);
                    window.setTimeout(() => setCopiedPromptId(null), 1400);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-white px-3 py-1 text-[11.5px] font-bold text-[#534b60] hover:text-[#20182d]"
                >
                  {copiedPromptId === item.id ? (
                    <Check className="size-3 text-emerald-600" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  {copiedPromptId === item.id ? "Copied" : "Copy prompt"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSentPromptsLog((prev) =>
                      prev.map((x) =>
                        x.id === item.id ? { ...x, status: "Sent to Workers" } : x,
                      ),
                    );
                    setPrompt(item.promptText);
                    runCouncilWithPrompt(item.promptText);
                  }}
                  disabled={isRunning}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d8cceb] bg-[#eee7fb] px-3 py-1 text-[11.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee] disabled:opacity-50"
                >
                  <Play className="size-3 fill-current" />
                  Run Workers with This Prompt
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
