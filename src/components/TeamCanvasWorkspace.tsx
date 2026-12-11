import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  MousePointer2,
  MessageSquare,
  Scale,
  Users2,
  GitBranch,
  KeyRound,
  StickyNote,
  Frame,
  MessageCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Trash2,
  Play,
  Send,
  GripHorizontal,
  Clock,
  Wand2,
  CheckCircle2,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import FigmaShareBar from "./FigmaShareBar";
import type { AccessSource, SharedComment } from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
  healthBadge,
  nowTimeLabel,
} from "../utils/format";

type TeamNodeKind =
  | "frame"
  | "sticky"
  | "chat"
  | "council"
  | "ai_team"
  | "task"
  | "vault";

type TeamNodeColor = "white" | "lavender" | "sky" | "mint" | "amber";

interface TeamCanvasNode {
  id: string;
  kind: TeamNodeKind;
  title: string;
  x: number;
  y: number;
  width: number;
  color: TeamNodeColor;
  author: string;
  connectedTo?: string;
  // Sticky / Frame content
  text?: string;
  // Chat node state
  chatModelRef?: string;
  chatMessages?: Array<{ role: "user" | "assistant"; text: string; source?: AccessSource }>;
  // 3-Model Council node state
  councilPrompt?: string;
  councilModelA?: string;
  councilModelB?: string;
  councilModelC?: string;
  councilTimeLimit?: number;
  councilCreditCap?: number;
  councilOutA?: string;
  councilOutB?: string;
  councilOutC?: string;
  councilBetterPrompt?: string;
  councilSentPrompts?: Array<{ id: string; target: string; text: string; time: string }>;
  // 2-Model AI Team node state
  teamModelA?: string;
  teamModelB?: string;
  teamPrompt?: string;
  teamResult?: string;
  // Multi-AI Task node state
  taskPrompt?: string;
  taskStages?: Array<{ label: string; model: string; status: "queued" | "running" | "done" }>;
}

interface CanvasPin {
  id: string;
  x: number;
  y: number;
  author: string;
  initials: string;
  color: string;
  text: string;
}

const COLOR_STYLES: Record<TeamNodeColor, string> = {
  white: "bg-white border-[#d8cceb]",
  lavender: "bg-[#eee7fb] border-[#c4b5fd]",
  sky: "bg-sky-50 border-sky-200",
  mint: "bg-emerald-50 border-emerald-200",
  amber: "bg-amber-50 border-amber-200",
};

const INITIAL_TEAM_NODES: TeamCanvasNode[] = [
  {
    id: "tn-frame",
    kind: "frame",
    title: "Acme Team · All-AI Shared Canvas",
    text: "Everything in Team lives on this canvas: Chat, 3-Model AI Council, 2-Model AI Teams, Tasks & API Vault. Drag any card or spawn new AI nodes from the dock below.",
    x: 32,
    y: 32,
    width: 320,
    color: "lavender",
    author: "Indrajeet Kumar",
  },
  {
    id: "tn-chat",
    kind: "chat",
    title: "Team AI Chat",
    x: 390,
    y: 32,
    width: 350,
    color: "white",
    author: "Riya Sharma",
    connectedTo: "tn-frame",
    chatModelRef: "anthropic:claude-sonnet-4",
    chatMessages: [
      { role: "user", text: "Summarize our lavender surface contrast check." },
      {
        role: "assistant",
        text: "#20182d on #f9f8fc yields >14:1 (AAA); #534b60 on #eee7fb holds 5.8:1 (AA Pass).",
        source: "team_byok",
      },
    ],
  },
  {
    id: "tn-council",
    kind: "council",
    title: "3-Model AI Council (Timer + Credit Cap)",
    x: 780,
    y: 32,
    width: 410,
    color: "white",
    author: "Indrajeet Kumar",
    connectedTo: "tn-chat",
    councilPrompt: "Compare rolling vs fixed UTC 6-hour credit windows for our India MVP.",
    councilModelA: "openai:gpt-4.1",
    councilModelB: "anthropic:claude-sonnet-4",
    councilModelC: "google:gemini-2.5-pro",
    councilTimeLimit: 30,
    councilCreditCap: 15,
    councilOutA: "Fixed UTC windows simplify ledger reconciliation & user explanations.",
    councilOutB: "Rolling windows avoid midnight spikes but require sliding-window queries.",
    councilOutC: "Use fixed 6h UTC windows with local timezone refresh countdown in TopBar.",
    councilBetterPrompt:
      "Compare fixed 6h UTC vs rolling credit windows with exact SQL ledger schema and local-TZ UI copy.",
    councilSentPrompts: [
      {
        id: "sp-1",
        target: "Worker A & B",
        text: "Include SQL credit_ledger reservation lock rules and local timezone display.",
        time: "03:45 AM",
      },
    ],
  },
  {
    id: "tn-team2",
    kind: "ai_team",
    title: "2-Model AI Team Pair",
    x: 32,
    y: 260,
    width: 330,
    color: "sky",
    author: "Aarav Mehta",
    connectedTo: "tn-frame",
    teamModelA: "openai:gpt-4.1",
    teamModelB: "anthropic:claude-sonnet-4",
    teamPrompt: "Draft & review Q4 team key rotation policy.",
    teamResult:
      "Model A drafted rotation runbook; Model B verified zero downtime & instant member revocation.",
  },
  {
    id: "tn-task",
    kind: "task",
    title: "Multi-AI Task Pipeline",
    x: 400,
    y: 345,
    width: 340,
    color: "mint",
    author: "Riya Sharma",
    connectedTo: "tn-team2",
    taskPrompt: "Synthesize Q4 user interviews into top 3 onboarding improvements.",
    taskStages: [
      { label: "1. Draft (Model A)", model: "claude-sonnet-4", status: "done" },
      { label: "2. Critique (Model B)", model: "gpt-4.1", status: "done" },
      { label: "3. Synthesis (Model A)", model: "claude-sonnet-4", status: "done" },
    ],
  },
  {
    id: "tn-vault",
    kind: "vault",
    title: "Team API Vault (Encrypted)",
    x: 780,
    y: 440,
    width: 340,
    color: "amber",
    author: "Indrajeet Kumar",
  },
];

export default function TeamCanvasWorkspace() {
  const {
    activeWorkspace,
    permittedModels,
    connections,
    recordCreditLifecycle,
  } = useWorkspace();

  const [nodes, setNodes] = useState<TeamCanvasNode[]>(INITIAL_TEAM_NODES);
  const [pins, setPins] = useState<CanvasPin[]>([
    {
      id: "tp-1",
      x: 730,
      y: 65,
      author: "Riya Sharma",
      initials: "RS",
      color: "#0ea5e9",
      text: "Running 3-model Council right on the board is super clean!",
    },
  ]);
  const [comments, setComments] = useState<SharedComment[]>([
    {
      id: "tc-1",
      author: "Riya Sharma",
      initials: "RS",
      color: "#0ea5e9",
      target: "3-Model AI Council",
      text: "Running 3-model Council right on the board is super clean!",
      time: "10m ago",
      resolved: false,
    },
  ]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<"select" | "comment">("select");
  const [zoom, setZoom] = useState<number>(0.9);
  const [fullscreen, setFullscreen] = useState(false);

  // Per-node transient inputs
  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [openPinId, setOpenPinId] = useState<string | null>(null);
  const [draftPinCoords, setDraftPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [draftPinText, setDraftPinText] = useState("");

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    setSelectedId(null);
  }, [activeWorkspace.id]);

  function onNodePointerDown(e: React.PointerEvent, node: TeamCanvasNode) {
    if (tool !== "select") return;
    e.stopPropagation();
    setSelectedId(node.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  }

  function onNodePointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / zoom;
    const dy = (e.clientY - d.startY) / zoom;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === d.nodeId
          ? {
              ...n,
              x: Math.max(12, Math.round(d.origX + dx)),
              y: Math.max(12, Math.round(d.origY + dy)),
            }
          : n,
      ),
    );
  }

  function onNodePointerUp() {
    dragRef.current = null;
  }

  function handleBoardClick(e: React.MouseEvent) {
    if (tool !== "comment" || !boardRef.current) {
      setSelectedId(null);
      return;
    }
    const rect = boardRef.current.getBoundingClientRect();
    const x = Math.max(20, Math.round((e.clientX - rect.left) / zoom));
    const y = Math.max(20, Math.round((e.clientY - rect.top) / zoom));
    setDraftPinCoords({ x, y });
  }

  function spawnNode(kind: TeamNodeKind) {
    const offset = (nodes.length % 5) * 34;
    const base: TeamCanvasNode = {
      id: `tn-${Date.now()}`,
      kind,
      title:
        kind === "chat"
          ? "Team AI Chat"
          : kind === "council"
            ? "3-Model AI Council"
            : kind === "ai_team"
              ? "2-Model AI Team"
              : kind === "task"
                ? "Multi-AI Task"
                : kind === "vault"
                  ? "Team API Vault"
                  : kind === "frame"
                    ? "Section Frame"
                    : "Team Sticky Note",
      x: 100 + offset,
      y: 100 + offset,
      width: kind === "council" ? 410 : kind === "sticky" ? 250 : 340,
      color:
        kind === "sticky"
          ? "amber"
          : kind === "frame"
            ? "lavender"
            : kind === "ai_team"
              ? "sky"
              : kind === "task"
                ? "mint"
                : "white",
      author: "Indrajeet Kumar",
      connectedTo: selectedId ?? undefined,
      text:
        kind === "sticky" || kind === "frame"
          ? "Edit notes here and drag anywhere on the shared team canvas."
          : undefined,
      chatModelRef: permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
      chatMessages: [],
      councilPrompt: "Evaluate architecture tradeoffs for our next sprint.",
      councilModelA: permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
      councilModelB: permittedModels[1]?.modelRef ?? "anthropic:claude-sonnet-4",
      councilModelC: permittedModels[2]?.modelRef ?? "google:gemini-2.5-pro",
      councilTimeLimit: 30,
      councilCreditCap: 15,
      councilSentPrompts: [],
      teamModelA: permittedModels[0]?.modelRef ?? "openai:gpt-4.1",
      teamModelB: permittedModels[1]?.modelRef ?? "anthropic:claude-sonnet-4",
      teamPrompt: "Collaborate on design review checklist.",
      taskPrompt: "Execute 2-model team pipeline on product brief.",
      taskStages: [
        { label: "1. Draft (Model A)", model: "claude-sonnet-4", status: "queued" },
        { label: "2. Critique (Model B)", model: "gpt-4.1", status: "queued" },
        { label: "3. Synthesis (Model A)", model: "claude-sonnet-4", status: "queued" },
      ],
    };
    setNodes((prev) => [...prev, base]);
    setSelectedId(base.id);
    setTool("select");
  }

  function runChatNode(nodeId: string) {
    const q = (chatInputs[nodeId] ?? "").trim();
    const target = nodes.find((n) => n.id === nodeId);
    if (!q || !target) return;
    const modelRef = target.chatModelRef ?? "anthropic:claude-sonnet-4";
    const ans = generateSimulatedAnswer(q, modelRef, "team_byok", activeWorkspace.name);
    setChatInputs((prev) => ({ ...prev, [nodeId]: "" }));
    setNodes((prev) =>
      prev.map((n) =>
        n.id !== nodeId
          ? n
          : {
              ...n,
              chatMessages: [
                ...(n.chatMessages ?? []),
                { role: "user", text: q },
                { role: "assistant", text: ans, source: "team_byok" },
              ],
            },
      ),
    );
    recordCreditLifecycle({
      modelRef,
      accessSource: "team_byok",
      reservedCredits: 0,
      actualCredits: 0,
      tokens: 280,
      estimatedCostInr: 0.22,
      latencyMs: 820,
      reference: "Team Canvas Chat",
    });
  }

  function runCouncilNode(nodeId: string, customPrompt?: string) {
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    const promptUsed = (customPrompt ?? target.councilPrompt ?? "").trim();
    if (!promptUsed) return;

    const mA = target.councilModelA ?? "openai:gpt-4.1";
    const mB = target.councilModelB ?? "anthropic:claude-sonnet-4";
    const mC = target.councilModelC ?? "google:gemini-2.5-pro";
    const outA = generateSimulatedAnswer(promptUsed, mA, "team_byok", activeWorkspace.name, "A");
    const outB = generateSimulatedAnswer(promptUsed, mB, "team_byok", activeWorkspace.name, "B");
    const better = `${promptUsed}\n[Refined by ${mC}]: Include Team-managed key boundaries, credit caps & edge cases.`;
    const outC = `Synthesis (${mC}): Combined strongest points from ${mA} & ${mB} within ${target.councilTimeLimit ?? 30}s / ${target.councilCreditCap ?? 15} cr cap.`;

    setNodes((prev) =>
      prev.map((n) =>
        n.id !== nodeId
          ? n
          : {
              ...n,
              councilPrompt: promptUsed,
              councilOutA: outA,
              councilOutB: outB,
              councilOutC: outC,
              councilBetterPrompt: better,
              councilSentPrompts: [
                {
                  id: `sp-${Date.now()}`,
                  target: `Workers (${mA} & ${mB})`,
                  text: better,
                  time: nowTimeLabel(),
                },
                ...(n.councilSentPrompts ?? []),
              ],
            },
      ),
    );

    recordCreditLifecycle({
      modelRef: mC,
      accessSource: "team_byok",
      reservedCredits: 0,
      actualCredits: 0,
      tokens: 640,
      estimatedCostInr: 0.45,
      latencyMs: 1120,
      reference: "Team Canvas 3-Model Council",
    });
  }

  function runTwoModelTeamNode(nodeId: string) {
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    const mA = target.teamModelA ?? "openai:gpt-4.1";
    const mB = target.teamModelB ?? "anthropic:claude-sonnet-4";
    const res = `2-Model Collaboration (${mA} + ${mB}):\n• ${mA} drafted initial proposal.\n• ${mB} reviewed assumptions & approved within Team limits.`;
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, teamResult: res } : n)),
    );
    recordCreditLifecycle({
      modelRef: mA,
      accessSource: "team_byok",
      reservedCredits: 0,
      actualCredits: 0,
      tokens: 390,
      estimatedCostInr: 0.28,
      latencyMs: 900,
      reference: "Team Canvas 2-Model Pair",
    });
  }

  function runTaskNode(nodeId: string) {
    setNodes((prev) =>
      prev.map((n) =>
        n.id !== nodeId
          ? n
          : {
              ...n,
              taskStages: (n.taskStages ?? []).map((st) => ({ ...st, status: "done" })),
            },
      ),
    );
    recordCreditLifecycle({
      modelRef: "anthropic:claude-sonnet-4",
      accessSource: "team_byok",
      reservedCredits: 0,
      actualCredits: 0,
      tokens: 510,
      estimatedCostInr: 0.34,
      latencyMs: 980,
      reference: "Team Canvas Multi-AI Task",
    });
  }

  function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    if (!draftPinCoords || !draftPinText.trim()) return;
    const newPin: CanvasPin = {
      id: `tp-${Date.now()}`,
      x: draftPinCoords.x,
      y: draftPinCoords.y,
      author: "Indrajeet Kumar",
      initials: "IK",
      color: "#5c32a6",
      text: draftPinText.trim(),
    };
    setPins((prev) => [...prev, newPin]);
    setComments((prev) => [
      {
        id: newPin.id,
        author: newPin.author,
        initials: newPin.initials,
        color: newPin.color,
        target: `Canvas (${newPin.x}, ${newPin.y})`,
        text: newPin.text,
        time: "Just now",
        resolved: false,
      },
      ...prev,
    ]);
    setDraftPinCoords(null);
    setDraftPinText("");
    setTool("select");
  }

  return (
    <div
      className={`flex flex-col gap-3 ${
        fullscreen ? "fixed inset-3 z-50 rounded-[26px] bg-[#f9f8fc] p-3 shadow-2xl" : ""
      }`}
    >
      {/* Figma Share & Presence Bar */}
      <FigmaShareBar
        resourceTitle={`Team Canvas · ${activeWorkspace.name}`}
        comments={comments}
        onAddComment={(target, text) =>
          setComments((prev) => [
            {
              id: `tc-${Date.now()}`,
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
        versions={[
          { id: "tv-1", label: "v3 · Added 3-model Council & Vault cards", time: "10m ago", author: "Indrajeet Kumar" },
          { id: "tv-2", label: "v2 · Riya ran Contrast Audit Chat", time: "35m ago", author: "Riya Sharma" },
        ]}
      />

      {/* Interactive All-AI Canvas */}
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-[24px] border border-[#d8cceb] bg-[#fbfaff] shadow-[0_18px_40px_-16px_rgba(32,24,45,0.2)]">
        {/* Canvas Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dbee] bg-white/95 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#20182d] px-3 py-1 text-[11px] font-bold text-white">
              All-AI Team Canvas
            </span>
            <span className="text-[12px] text-[#534b60]">
              Chat, 3-Model Council, 2-Model Teams, Tasks & API Vault on one shared board
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white hover:bg-[#eee7fb]"
            >
              <ZoomOut className="size-3.5" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-[12px] font-bold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white hover:bg-[#eee7fb]"
            >
              <ZoomIn className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(0.9)}
              aria-label="Reset zoom"
              className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white hover:bg-[#eee7fb]"
            >
              <RotateCcw className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              aria-label="Toggle fullscreen canvas"
              className="ml-1 flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-[#eee7fb] text-[#5c32a6]"
            >
              {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            </button>
          </div>
        </div>

        {/* Dotted Infinite-Style Artboard */}
        <div className={`relative w-full overflow-auto ${fullscreen ? "flex-1" : "h-[640px]"}`}>
          <div
            ref={boardRef}
            onClick={handleBoardClick}
            className={`relative min-h-[760px] min-w-[1320px] origin-top-left ${
              tool === "comment" ? "cursor-crosshair" : "cursor-default"
            }`}
            style={{
              transform: `scale(${zoom})`,
              backgroundImage: "radial-gradient(#d8cceb 1.2px, transparent 1.2px)",
              backgroundSize: "20px 20px",
              backgroundColor: "#fbfaff",
            }}
          >
            {/* Connectors */}
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
              {nodes.map((node) => {
                if (!node.connectedTo) return null;
                const parent = nodes.find((p) => p.id === node.connectedTo);
                if (!parent) return null;
                const x1 = parent.x + parent.width / 2;
                const y1 = parent.y + 60;
                const x2 = node.x + node.width / 2;
                const y2 = node.y + 50;
                const mx = (x1 + x2) / 2;
                return (
                  <path
                    key={`c-${node.id}`}
                    d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke="#b79fe0"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                );
              })}
            </svg>

            {/* Live Teammate Cursors */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 flex items-center gap-1"
              animate={{ x: [620, 740, 660, 620], y: [290, 210, 320, 290] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            >
              <MousePointer2 className="size-4 fill-sky-500 text-white drop-shadow" />
              <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                Riya Sharma
              </span>
            </motion.div>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 flex items-center gap-1"
              animate={{ x: [290, 360, 260, 290], y: [460, 410, 480, 460] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            >
              <MousePointer2 className="size-4 fill-emerald-500 text-white drop-shadow" />
              <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                Aarav Mehta
              </span>
            </motion.div>

            {/* Draggable AI & Note Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedId === node.id;
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => onNodePointerDown(e, node)}
                  onPointerMove={onNodePointerMove}
                  onPointerUp={onNodePointerUp}
                  onClick={(e) => e.stopPropagation()}
                  style={{ left: node.x, top: node.y, width: node.width }}
                  className={`absolute z-20 rounded-[18px] border p-3.5 shadow-[0_14px_30px_-14px_rgba(32,24,45,0.22)] ${
                    COLOR_STYLES[node.color]
                  } ${isSelected ? "ring-2 ring-[#5c32a6]" : ""}`}
                >
                  {/* Node Drag Header */}
                  <div className="flex cursor-grab items-center justify-between gap-2 border-b border-black/10 pb-2 active:cursor-grabbing">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <GripHorizontal className="size-3.5 shrink-0 text-[#534b60]" />
                      <span className="truncate text-[11px] font-bold uppercase tracking-[1px] text-[#5c32a6]">
                        {node.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNodes((prev) => prev.filter((x) => x.id !== node.id))}
                      aria-label="Delete node"
                      className="rounded-full p-1 text-[#534b60] hover:bg-black/5 hover:text-rose-600"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>

                  {/* Node Body by Kind */}
                  {(node.kind === "frame" || node.kind === "sticky") && (
                    <textarea
                      rows={3}
                      value={node.text ?? ""}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((x) => (x.id === node.id ? { ...x, text: e.target.value } : x)),
                        )
                      }
                      className="mt-2 w-full resize-none rounded-[10px] bg-black/[0.03] p-2 text-[12.5px] leading-[18px] text-[#20182d] focus:bg-white focus:outline-none"
                    />
                  )}

                  {node.kind === "chat" && (
                    <div className="mt-2 space-y-2" onPointerDown={(e) => e.stopPropagation()}>
                      <select
                        value={node.chatModelRef}
                        onChange={(e) =>
                          setNodes((prev) =>
                            prev.map((x) =>
                              x.id === node.id ? { ...x, chatModelRef: e.target.value } : x,
                            ),
                          )
                        }
                        className="w-full rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-2.5 py-1 text-[11.5px] font-bold text-[#20182d]"
                      >
                        {permittedModels.map((m) => (
                          <option key={m.modelRef} value={m.modelRef}>
                            {m.providerName} · {m.name} (Team-managed key)
                          </option>
                        ))}
                      </select>

                      <div className="max-h-[140px] space-y-1.5 overflow-y-auto rounded-[12px] bg-[#f9f8fc] p-2 text-[12px]">
                        {(node.chatMessages ?? []).length === 0 ? (
                          <p className="text-[#534b60]">Ask inside this canvas chat node...</p>
                        ) : (
                          node.chatMessages?.map((m, i) => (
                            <div
                              key={i}
                              className={`rounded-[10px] p-2 ${
                                m.role === "user"
                                  ? "bg-[#5c32a6] text-white"
                                  : "border border-[#e2dbee] bg-white text-[#20182d]"
                              }`}
                            >
                              {m.source && (
                                <span
                                  className={`mb-1 inline-block rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${credentialBadgeClasses(
                                    m.source,
                                  )}`}
                                >
                                  {credentialLabel(m.source)}
                                </span>
                              )}
                              <p className="whitespace-pre-wrap">{m.text}</p>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={chatInputs[node.id] ?? ""}
                          onChange={(e) =>
                            setChatInputs((prev) => ({ ...prev, [node.id]: e.target.value }))
                          }
                          placeholder="Ask team AI..."
                          className="min-w-0 flex-1 rounded-full border border-[#e2dbee] bg-white px-3 py-1 text-[12px] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => runChatNode(node.id)}
                          className="rounded-full bg-[#5c32a6] px-3 py-1 text-white"
                        >
                          <Send className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {node.kind === "council" && (
                    <div className="mt-2 space-y-2 text-[11.5px]" onPointerDown={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap items-center justify-between gap-1 rounded-[10px] bg-[#eee7fb] px-2.5 py-1 font-bold text-[#5c32a6]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {node.councilTimeLimit}s limit
                        </span>
                        <span>Cap: {node.councilCreditCap} cr</span>
                      </div>

                      <textarea
                        rows={2}
                        value={node.councilPrompt ?? ""}
                        onChange={(e) =>
                          setNodes((prev) =>
                            prev.map((x) =>
                              x.id === node.id ? { ...x, councilPrompt: e.target.value } : x,
                            ),
                          )
                        }
                        className="w-full rounded-[10px] border border-[#e2dbee] bg-[#f9f8fc] p-2 text-[12px] text-[#20182d]"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="rounded-[10px] border border-[#e2dbee] bg-[#f9f8fc] p-2">
                          <p className="font-bold text-[#5c32a6]">A: {node.councilModelA}</p>
                          <p className="mt-0.5 line-clamp-3 text-[#20182d]">
                            {node.councilOutA ?? "Ready"}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#e2dbee] bg-[#f9f8fc] p-2">
                          <p className="font-bold text-sky-700">B: {node.councilModelB}</p>
                          <p className="mt-0.5 line-clamp-3 text-[#20182d]">
                            {node.councilOutB ?? "Ready"}
                          </p>
                        </div>
                      </div>

                      {node.councilOutC && (
                        <div className="rounded-[10px] bg-[#241738] p-2.5 text-white">
                          <p className="flex items-center gap-1 font-bold text-[#e4d4ff]">
                            <Wand2 className="size-3" />
                            3rd Model ({node.councilModelC})
                          </p>
                          <p className="mt-1 text-white/90">{node.councilOutC}</p>
                          {node.councilBetterPrompt && (
                            <div className="mt-1.5 rounded-[8px] bg-white/10 p-1.5 text-[11px] text-[#38bdf8]">
                              <strong>Better Prompt:</strong> {node.councilBetterPrompt}
                            </div>
                          )}
                        </div>
                      )}

                      {(node.councilSentPrompts ?? []).length > 0 && (
                        <div className="max-h-[75px] space-y-1 overflow-y-auto rounded-[10px] border border-[#e2dbee] bg-[#f9f8fc] p-2">
                          <p className="text-[10px] font-bold uppercase text-[#5c32a6]">
                            Prompts Sent by 3rd Model ({node.councilSentPrompts?.length})
                          </p>
                          {node.councilSentPrompts?.map((sp) => (
                            <p key={sp.id} className="text-[11px] text-[#20182d]">
                              • <strong>{sp.target}:</strong> {sp.text}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => runCouncilNode(node.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#5c32a6] px-3 py-1.5 text-[11.5px] font-bold text-white"
                        >
                          <Play className="size-3 fill-current" />
                          Run 3-Model Council
                        </button>
                        {node.councilBetterPrompt && (
                          <button
                            type="button"
                            onClick={() => runCouncilNode(node.id, node.councilBetterPrompt)}
                            className="rounded-full border border-[#d8cceb] bg-[#eee7fb] px-3 py-1.5 text-[11px] font-bold text-[#5c32a6]"
                          >
                            Re-run Better Prompt
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {node.kind === "ai_team" && (
                    <div className="mt-2 space-y-2 text-[12px]" onPointerDown={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-[#5c32a6]">
                        <span>A: {node.teamModelA}</span>
                        <span>+</span>
                        <span>B: {node.teamModelB}</span>
                      </div>
                      <textarea
                        rows={2}
                        value={node.teamPrompt ?? ""}
                        onChange={(e) =>
                          setNodes((prev) =>
                            prev.map((x) =>
                              x.id === node.id ? { ...x, teamPrompt: e.target.value } : x,
                            ),
                          )
                        }
                        className="w-full rounded-[10px] border border-sky-200 bg-white p-2 text-[12px]"
                      />
                      {node.teamResult && (
                        <p className="whitespace-pre-wrap rounded-[10px] bg-white p-2 text-[11.5px] text-[#20182d]">
                          {node.teamResult}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => runTwoModelTeamNode(node.id)}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#145aaf] px-3 py-1.5 text-[11.5px] font-bold text-white"
                      >
                        <Play className="size-3 fill-current" />
                        Run 2-Model Team
                      </button>
                    </div>
                  )}

                  {node.kind === "task" && (
                    <div className="mt-2 space-y-2 text-[12px]" onPointerDown={(e) => e.stopPropagation()}>
                      <p className="text-[12px] font-medium text-[#20182d]">{node.taskPrompt}</p>
                      <div className="space-y-1">
                        {node.taskStages?.map((st, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-[10px] bg-white px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="font-semibold text-[#20182d]">{st.label}</span>
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="size-3" />
                              {st.status}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => runTaskNode(node.id)}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#217a4b] px-3 py-1.5 text-[11.5px] font-bold text-white"
                      >
                        <Play className="size-3 fill-current" />
                        Execute Pipeline
                      </button>
                    </div>
                  )}

                  {node.kind === "vault" && (
                    <div className="mt-2 space-y-1.5 text-[11.5px]" onPointerDown={(e) => e.stopPropagation()}>
                      {connections.map((c) => {
                        const badge = healthBadge(c.status);
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-[10px] bg-white px-2.5 py-1.5"
                          >
                            <div>
                              <p className="font-bold text-[#20182d]">{c.label}</p>
                              <p className="font-mono text-[10.5px] text-[#534b60]">
                                {c.maskedSuffix}
                              </p>
                            </div>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                        );
                      })}
                      <p className="text-[10.5px] text-[#534b60]">
                        Org-owned keys; secrets stay server-side.
                      </p>
                    </div>
                  )}

                  <p className="mt-2 text-[10px] font-medium text-[#534b60]">
                    Canvas owner: {node.author}
                  </p>
                </div>
              );
            })}

            {/* Comment Pins */}
            {pins.map((pin) => (
              <div
                key={pin.id}
                style={{ left: pin.x, top: pin.y }}
                className="absolute z-30"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenPinId((p) => (p === pin.id ? null : pin.id));
                }}
              >
                <button
                  type="button"
                  className="flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full rounded-bl-none border-2 border-white text-[10px] font-bold text-white shadow-md"
                  style={{ backgroundColor: pin.color }}
                >
                  {pin.initials}
                </button>
                {openPinId === pin.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 w-56 rounded-[14px] border border-[#e2dbee] bg-white p-3 text-[12px] shadow-xl"
                  >
                    <p className="font-bold text-[#20182d]">{pin.author}</p>
                    <p className="mt-1 text-[#534b60]">{pin.text}</p>
                  </div>
                )}
              </div>
            ))}

            {draftPinCoords && (
              <form
                onSubmit={handleSavePin}
                onClick={(e) => e.stopPropagation()}
                style={{ left: draftPinCoords.x, top: draftPinCoords.y }}
                className="absolute z-40 w-60 rounded-[16px] border border-[#5c32a6] bg-white p-3 shadow-2xl"
              >
                <p className="text-[11px] font-bold uppercase text-[#5c32a6]">Pin Comment</p>
                <input
                  autoFocus
                  type="text"
                  value={draftPinText}
                  onChange={(e) => setDraftPinText(e.target.value)}
                  placeholder="Write comment..."
                  className="mt-1.5 w-full rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12px] focus:outline-none"
                />
                <div className="mt-2 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraftPinCoords(null)}
                    className="rounded-full px-2.5 py-1 text-[11px] font-bold text-[#534b60]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#5c32a6] px-3 py-1 text-[11px] font-bold text-white"
                  >
                    Post
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Figma-Style All-AI Floating Dock */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-[#e2dbee] bg-white/95 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setTool("select")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${
              tool === "select"
                ? "bg-[#5c32a6] text-white"
                : "border border-[#e2dbee] bg-[#f9f8fc] text-[#20182d]"
            }`}
          >
            <MousePointer2 className="size-3.5" />
            Move
          </button>

          <button
            type="button"
            onClick={() => spawnNode("chat")}
            className="inline-flex items-center gap-1 rounded-full border border-[#d8cceb] bg-[#eee7fb] px-3 py-1.5 text-[11.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
          >
            <MessageSquare className="size-3.5" />
            + Chat
          </button>

          <button
            type="button"
            onClick={() => spawnNode("council")}
            className="inline-flex items-center gap-1 rounded-full border border-[#d8cceb] bg-[#eee7fb] px-3 py-1.5 text-[11.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
          >
            <Scale className="size-3.5" />
            + 3-Model Council
          </button>

          <button
            type="button"
            onClick={() => spawnNode("ai_team")}
            className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11.5px] font-bold text-sky-700 hover:bg-sky-100"
          >
            <Users2 className="size-3.5" />
            + 2-Model Team
          </button>

          <button
            type="button"
            onClick={() => spawnNode("task")}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11.5px] font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <GitBranch className="size-3.5" />
            + Task
          </button>

          <button
            type="button"
            onClick={() => spawnNode("vault")}
            className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11.5px] font-bold text-amber-800 hover:bg-amber-100"
          >
            <KeyRound className="size-3.5" />
            + API Vault
          </button>

          <button
            type="button"
            onClick={() => spawnNode("sticky")}
            className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[11.5px] font-bold text-[#20182d] hover:bg-[#eee7fb]"
          >
            <StickyNote className="size-3.5 text-[#5c32a6]" />
            + Sticky
          </button>

          <button
            type="button"
            onClick={() => spawnNode("frame")}
            className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[11.5px] font-bold text-[#20182d] hover:bg-[#eee7fb]"
          >
            <Frame className="size-3.5 text-[#5c32a6]" />
            + Frame
          </button>

          <button
            type="button"
            onClick={() => setTool((t) => (t === "comment" ? "select" : "comment"))}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${
              tool === "comment"
                ? "bg-[#145aaf] text-white"
                : "border border-[#e2dbee] bg-[#f9f8fc] text-[#20182d]"
            }`}
          >
            <MessageCircle className="size-3.5" />
            {tool === "comment" ? "Click Board..." : "Pin Comment"}
          </button>
        </div>
      </div>
    </div>
  );
}
