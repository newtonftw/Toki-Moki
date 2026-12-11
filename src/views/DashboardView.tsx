import { motion } from "motion/react";
import {
  MessageSquare,
  Scale,
  Users2,
  FolderPlus,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import GlowBorderCard from "../components/GlowBorderCard";
import TokiOrb from "../components/TokiOrb";
import TeamCanvasWorkspace from "../components/TeamCanvasWorkspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  formatLocalTime,
  healthBadge,
  workspaceBadgeClasses,
} from "../utils/format";

const SECTION_EASE: [number, number, number, number] = [0.5, 0, 0.5, 1];

export default function DashboardView() {
  const {
    activeWorkspace,
    setActiveNav,
    permittedModels,
    connections,
    conversations,
    setActiveConversationId,
    tasks,
    usageEvents,
    notifications,
    resetSixHourWindow,
  } = useWorkspace();

  const byokSpendTotal = connections.reduce((sum, c) => sum + c.currentMonthSpendInr, 0);
  const warnings = connections.filter((c) => c.status !== "valid");
  const creditPct = Math.round(
    (activeWorkspace.platformCreditsRemaining / Math.max(1, activeWorkspace.platformCreditsTotal)) *
      100,
  );

  // Team workspace: all AI features live on the Figma-style Canvas, while sidebar stays 4 items
  if (activeWorkspace.type === "team") {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#e2dbee] bg-[#eee7fb]/80 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#5c32a6]">
                TEAM WORKSPACE · CANVAS MODE
              </span>
              <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-sky-700">
                {activeWorkspace.organisationName ?? activeWorkspace.badgeLabel}
              </span>
            </div>
            <h1 className="mt-1 font-display text-[24px] sm:text-[28px] font-extrabold tracking-[-0.8px] text-[#20182d]">
              {activeWorkspace.name} — Everything on the Canvas
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="rounded-full border border-[#d8cceb] bg-white px-3 py-1.5 font-bold text-[#5c32a6]">
              {activeWorkspace.platformCreditsRemaining}/{activeWorkspace.platformCreditsTotal} cr left
            </span>
            <span className="rounded-full border border-[#d8cceb] bg-white px-3 py-1.5 font-bold text-[#20182d]">
              BYOK Est: ₹{byokSpendTotal.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => setActiveNav("usage")}
              className="rounded-full bg-[#5c32a6] px-3.5 py-1.5 font-bold text-white hover:opacity-90"
            >
              Usage & Limits →
            </button>
          </div>
        </div>

        <TeamCanvasWorkspace />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      {/* Welcome Hero Card — matches portfolio Introduction card styling */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: SECTION_EASE }}
        className="relative overflow-hidden rounded-[22px] sm:rounded-[30px] bg-[#eee7fb] p-6 sm:p-8 border border-[#e2dbee]"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[680px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px] text-[#5c32a6]">
                01 / MULTI-AI WORKSPACE
              </p>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[1px] ${workspaceBadgeClasses(
                  activeWorkspace.type,
                )}`}
              >
                {activeWorkspace.badgeLabel} Scope
              </span>
            </div>

            <h1 className="mt-2 font-display text-[32px] sm:text-[46px] font-extrabold leading-[1.08] tracking-[-1.6px] bg-gradient-to-r from-[#20182d] via-[#5c32a6] to-[#8b5cf6] bg-clip-text text-transparent">
              All your AI models. One workspace. Better answers.
            </h1>

            <p className="mt-3 text-[15px] sm:text-[17px] leading-[25px] text-[#534b60]">
              Active in <span className="font-bold text-[#20182d]">{activeWorkspace.name}</span> —{" "}
              {permittedModels.length} permitted models ready,{" "}
              <span className="font-semibold text-[#5c32a6]">
                {activeWorkspace.platformCreditsRemaining} platform credits
              </span>{" "}
              remaining until {formatLocalTime(activeWorkspace.nextRefreshIso)}.
            </p>
          </div>

          <div className="flex items-center gap-4 self-start lg:self-center">
            <div className="rounded-[22px] border border-[#e2dbee] bg-white/85 px-4 py-3 shadow-xs backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <TokiOrb size="md" active />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                    Toki Router Ready
                  </p>
                  <p className="text-[14px] font-bold text-[#20182d]">
                    Zero silent payer switches
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Warnings Banner (disconnected keys, exhausted quota, policy restrictions) */}
      {(warnings.length > 0 || notifications.some((n) => n.kind === "warning" && !n.read)) && (
        <div className="flex flex-col gap-2 rounded-[20px] border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-[14px] font-bold text-amber-950">
                {warnings.length > 0
                  ? `${warnings.length} provider connection needs attention in ${activeWorkspace.name}`
                  : "Provider quota warning active"}
              </p>
              <p className="text-[13px] text-amber-800">
                {warnings[0]
                  ? `${warnings[0].label} (${warnings[0].maskedSuffix}) is ${warnings[0].status.replace("_", " ")}. Fallback stays off across payers unless you approve.`
                  : "Check Models & API Connections to inspect key health."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav("connections")}
            className="shrink-0 self-start rounded-[100px] border border-amber-300 bg-white px-4 py-2 text-[12px] font-bold text-amber-900 hover:bg-amber-100 sm:self-center"
          >
            Inspect Connections
          </button>
        </div>
      )}

      {/* Primary Actions — 4 cards with portfolio conic gradient borders */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
            Quick Actions
          </p>
          <span className="text-[13px] font-medium text-[#534b60]">
            What can you do right now?
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <GlowBorderCard
            gradient="conic-gradient(from 0deg, #5c32a6, #8b5cf6, #38bdf8, #c4b5fd, #5c32a6)"
            innerClassName="bg-white p-5"
          >
            <button
              type="button"
              onClick={() => setActiveNav("chat")}
              className="flex h-full w-full flex-col justify-between text-left"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-[#eee7fb] text-[#5c32a6]">
                  <MessageSquare className="size-5" />
                </span>
                <ArrowUpRight className="size-4 text-[#534b60]" />
              </div>
              <div className="mt-4">
                <h2 className="text-[18px] font-bold tracking-[-0.4px] text-[#20182d]">
                  New Chat
                </h2>
                <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                  Stream from any permitted model with clear credential & token attribution.
                </p>
              </div>
            </button>
          </GlowBorderCard>

          <GlowBorderCard
            gradient="conic-gradient(from 90deg, #145aaf, #38bdf8, #8b5cf6, #93c5fd, #145aaf)"
            innerClassName="bg-white p-5"
          >
            <button
              type="button"
              onClick={() => setActiveNav("council")}
              className="flex h-full w-full flex-col justify-between text-left"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                  <Scale className="size-5" />
                </span>
                <ArrowUpRight className="size-4 text-[#534b60]" />
              </div>
              <div className="mt-4">
                <h2 className="text-[18px] font-bold tracking-[-0.4px] text-[#20182d]">
                  Compare Models
                </h2>
                <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                  Run AI Council side-by-side with optional blind review & Judge scoring.
                </p>
              </div>
            </button>
          </GlowBorderCard>

          <GlowBorderCard
            gradient="conic-gradient(from 180deg, #217a4b, #34d399, #84cc16, #a7f3d0, #217a4b)"
            innerClassName="bg-white p-5"
          >
            <button
              type="button"
              onClick={() => setActiveNav("tasks")}
              className="flex h-full w-full flex-col justify-between text-left"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Users2 className="size-5" />
                </span>
                <ArrowUpRight className="size-4 text-[#534b60]" />
              </div>
              <div className="mt-4">
                <h2 className="text-[18px] font-bold tracking-[-0.4px] text-[#20182d]">
                  Start AI Team Task
                </h2>
                <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                  Execute Plan → Parallel → Review → Synthesis with cost preview.
                </p>
              </div>
            </button>
          </GlowBorderCard>

          <GlowBorderCard
            gradient="conic-gradient(from 270deg, #f472b6, #8b5cf6, #fbbf24, #c084fc, #f472b6)"
            innerClassName="bg-white p-5"
          >
            <button
              type="button"
              onClick={() => setActiveNav("projects")}
              className="flex h-full w-full flex-col justify-between text-left"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-700">
                  <FolderPlus className="size-5" />
                </span>
                <ArrowUpRight className="size-4 text-[#534b60]" />
              </div>
              <div className="mt-4">
                <h2 className="text-[18px] font-bold tracking-[-0.4px] text-[#20182d]">
                  Shared Canvas
                </h2>
                <p className="mt-1 text-[13px] leading-[19px] text-[#534b60]">
                  Figma-style shared boards with live collaborators, comments & permissions.
                </p>
              </div>
            </button>
          </GlowBorderCard>
        </div>
      </section>

      {/* Usage Card + Connected Providers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Usage Card — matches deep violet portfolio Contact card */}
        <section
          className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-[24px] p-6 text-white shadow-[0_18px_40px_-14px_rgba(36,23,56,0.45)]"
          style={{
            backgroundImage:
              "linear-gradient(145.48deg, rgb(36, 23, 56) 0%, rgb(76, 39, 133) 100%)",
          }}
        >
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#e4d4ff]">
                Six-Hour Usage & Allowance
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
                <Clock className="size-3" />
                Next refresh {formatLocalTime(activeWorkspace.nextRefreshIso)}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-[44px] font-extrabold leading-none tracking-[-1.8px]">
                {activeWorkspace.platformCreditsRemaining}
              </span>
              <span className="text-[16px] font-medium text-[#e4d4ff]">
                / {activeWorkspace.platformCreditsTotal} platform credits
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#c084fc] to-[#f472b6] transition-all duration-500"
                style={{ width: `${creditPct}%` }}
              />
            </div>
            <p className="mt-2 text-[12px] text-[#f0e5ff]/85">
              Credits do not roll over. BYOK calls never deduct platform credits.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-[18px] border border-white/15 bg-white/[0.07] p-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#e4d4ff]">
                BYOK Est. Spend
              </p>
              <p className="mt-1 text-[20px] font-bold">₹{byokSpendTotal.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#e4d4ff]">
                {activeWorkspace.type === "client" ? "Client Isolation" : "Active Mode"}
              </p>
              <p className="mt-1 text-[15px] font-bold">
                {activeWorkspace.type === "client" ? "Client-Scoped BYOK" : "Platform + BYOK"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveNav("usage")}
              className="rounded-[100px] bg-white px-4 py-2 text-[13px] font-bold text-[#241738] hover:opacity-90"
            >
              View Credit Ledger
            </button>
            <button
              type="button"
              onClick={resetSixHourWindow}
              className="rounded-[100px] border border-white/25 bg-white/10 px-4 py-2 text-[13px] font-bold text-white hover:bg-white/20"
            >
              Simulate 6h Refresh
            </button>
          </div>
        </section>

        {/* Connected Provider Cards */}
        <section className="lg:col-span-7 flex flex-col gap-4 rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
                Connected Providers ({activeWorkspace.name})
              </p>
              <h2 className="text-[22px] font-bold tracking-[-0.6px] text-[#20182d]">
                Which models & keys are ready?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("connections")}
              className="rounded-[100px] border border-[#d8cceb] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#5c32a6] hover:bg-[#eee7fb]"
            >
              Manage Keys
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Always show Platform-provided access card */}
            <div className="rounded-[18px] border border-[#e2dbee] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="size-4 text-[#5c32a6]" />
                  <span className="text-[14px] font-bold text-[#20182d]">
                    Platform-Provided Access
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="size-3" />
                  Healthy
                </span>
              </div>
              <p className="mt-2 text-[12.5px] text-[#534b60]">
                {permittedModels.filter((m) => m.platformEligible).length} platform-eligible models
                covered by your six-hour credit pool.
              </p>
            </div>

            {connections.map((conn) => {
              const badge = healthBadge(conn.status);
              return (
                <div key={conn.id} className="rounded-[18px] border border-[#e2dbee] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[14px] font-bold text-[#20182d]">
                      {conn.label}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-mono text-[#534b60]">
                    {conn.providerName} · {conn.maskedSuffix}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[12px] text-[#534b60]">
                    <span>{conn.allowedModelIds.length} models enabled</span>
                    <span className="font-semibold text-[#20182d]">
                      ₹{conn.currentMonthSpendInr.toFixed(2)} est.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Conversations, Saved Prompts & Recent AI Task Runs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Conversations */}
        <section className="rounded-[22px] border border-[#e2dbee] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#20182d]">Recent Conversations</h3>
            <button
              type="button"
              onClick={() => setActiveNav("chat")}
              className="text-[12px] font-bold text-[#5c32a6] hover:underline"
            >
              Open Chat
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {conversations.length === 0 ? (
              <p className="text-[13px] text-[#534b60]">No threads in this workspace yet.</p>
            ) : (
              conversations.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConversationId(c.id);
                    setActiveNav("chat");
                  }}
                  className="rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3 text-left transition-colors hover:bg-[#eee7fb]/60"
                >
                  <p className="truncate text-[13.5px] font-bold text-[#20182d]">{c.title}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${credentialBadgeClasses(
                        c.accessSource,
                      )}`}
                    >
                      {credentialLabel(c.accessSource)}
                    </span>
                    <span className="text-[11px] text-[#534b60]">{c.updatedAt}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Saved Prompts */}
        <section className="rounded-[22px] border border-[#e2dbee] bg-white p-5">
          <h3 className="text-[16px] font-bold text-[#20182d]">Saved Prompts</h3>
          <p className="mt-0.5 text-[12px] text-[#534b60]">
            Click any prompt to launch in Chat.
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            {activeWorkspace.savedPrompts.length === 0 ? (
              <p className="text-[13px] text-[#534b60]">No saved prompts yet.</p>
            ) : (
              activeWorkspace.savedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveNav("chat")}
                  className="rounded-[16px] border border-[#e2dbee] bg-[#f0ebf8]/60 p-3 text-left text-[13px] leading-[19px] text-[#20182d] transition-colors hover:bg-[#eee7fb]"
                >
                  “{prompt}”
                </button>
              ))
            )}
          </div>
        </section>

        {/* Recent AI Task Runs & Activity */}
        <section className="rounded-[22px] border border-[#e2dbee] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#20182d]">Recent Runs & Activity</h3>
            <button
              type="button"
              onClick={() => setActiveNav("tasks")}
              className="text-[12px] font-bold text-[#5c32a6] hover:underline"
            >
              All Tasks
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {tasks.slice(0, 2).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveNav("tasks")}
                className="rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] p-3 text-left hover:bg-[#eee7fb]/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-bold text-[#20182d]">{t.title}</p>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-[#534b60]">
                  {t.teamName} · {t.stages.length} stages · {t.actualCredits} cr / ₹
                  {t.actualCostInr.toFixed(2)}
                </p>
              </button>
            ))}

            {usageEvents.slice(0, 2).map((ev) => (
              <div
                key={ev.id}
                className="rounded-[16px] border border-[#e2dbee] bg-white p-3 text-[12px]"
              >
                <div className="flex items-center justify-between font-semibold text-[#20182d]">
                  <span>{ev.modelRef}</span>
                  <span>{ev.tokens} tok</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#534b60]">
                  {ev.userName} · {credentialLabel(ev.accessSource)} · {ev.timestamp}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
