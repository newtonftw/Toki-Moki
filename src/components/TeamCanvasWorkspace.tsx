import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  MousePointer2,
  Hand,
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
  Maximize2,
  Minimize2,
  LocateFixed,
  Trash2,
  Copy,
  Link2,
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
  text?: string;
  chatModelRef?: string;
  chatMessages?: Array<{ role: "user" | "assistant"; text: string; source?: AccessSource }>;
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
  teamModelA?: string;
  teamModelB?: string;
  teamPrompt?: string;
  teamResult?: string;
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

const SWATCH_BG: Record<TeamNodeColor, string> = {
  white: "bg-white",
  lavender: "bg-[#c4b5fd]",
  sky: "bg-sky-300",
  mint: "bg-emerald-300",
  amber: "bg-amber-300",
};

const INITIAL_TEAM_NODES: TeamCanvasNode[] = [
  {
    id: "tn-frame",
    kind: "frame",
    title: "Acme Team · All-AI Shared Canvas",
    text: "Everything in Team lives on this infinite canvas: Chat, 3-Model AI Council, 2-Model AI Teams, Tasks & API Vault. Drag nodes, pan with Hand/Space, or zoom.",
    x: 40,
    y: 40,
    width: 320,
    color: "lavender",
    author: "Indrajeet Kumar",
  },
  {
    id: "tn-chat",
    kind: "chat",
    title: "Team AI Chat",
    x: 410,
    y: 40,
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
    x: 810,
    y: 40,
    width: 420,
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
    x: 40,
    y: 280,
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
    x: 420,
    y: 370,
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
    x: 810,
    y: 470,
    width: 340,
    color: "amber",
    author: "Indrajeet Kumar",
  },
];

type ToolMode = "select" | "hand" | "comment";

export default function TeamCanvasWorkspace() {
  const {
    activeWorkspace,
    setActiveNav,
    permittedModels,
    connections,
    recordCreditLifecycle,
  } = useWorkspace();

  const [nodes, setNodes] = useState<TeamCanvasNode[]>(INITIAL_TEAM_NODES);
  const [pins, setPins] = useState<CanvasPin[]>([
    {
      id: "tp-1",
      x: 770,
      y: 75,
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
  const [linkingFromId, setLinkingFromId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolMode>("select");
  const [spacePressed, setSpacePressed] = useState(false);

  // Camera pan & zoom state
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 24, y: 20 });
  const [zoom, setZoom] = useState<number>(0.88);
  const [fullscreen, setFullscreen] = useState(false);

  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [openPinId, setOpenPinId] = useState<string | null>(null);
  const [draftPinCoords, setDraftPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [draftPinText, setDraftPinText] = useState("");

  const viewportRef = useRef<HTMLDivElement | null>(null);

  const dragNodeRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeNodeRef = useRef<{
    nodeId: string;
    startX: number;
    origWidth: number;
  } | null>(null);

  const panDragRef = useRef<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const fitToScreen = useCallback(() => {
    if (!viewportRef.current || nodes.length === 0) {
      setPan({ x: 24, y: 20 });
      setZoom(0.9);
      return;
    }
    const rect = viewportRef.current.getBoundingClientRect();
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + n.width));
    const maxY = Math.max(...nodes.map((n) => n.y + 340));

    const contentW = Math.max(400, maxX - minX + 80);
    const contentH = Math.max(300, maxY - minY + 120);
    const nextZoom = Math.max(
      0.45,
      Math.min(1.1, Math.min(rect.width / contentW, rect.height / contentH)),
    );
    const nextPanX = Math.round((rect.width - contentW * nextZoom) / 2 - minX * nextZoom + 20);
    const nextPanY = Math.round(24 - minY * nextZoom);
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({ x: nextPanX, y: nextPanY });
  }, [nodes]);

  // Keyboard shortcuts (Figma-like: V, H, C, F, Space, Esc)
  useEffect(() => {
    const isInputFocused = () => {
      const tag = document.activeElement?.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedId(null);
        setLinkingFromId(null);
        setDraftPinCoords(null);
        setFullscreen(false);
        return;
      }
      if (isInputFocused()) return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
      } else if (e.key.toLowerCase() === "v") {
        setTool("select");
      } else if (e.key.toLowerCase() === "h") {
        setTool("hand");
      } else if (e.key.toLowerCase() === "c") {
        setTool("comment");
      } else if (e.key.toLowerCase() === "f") {
        setFullscreen((prev) => !prev);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    setSelectedId(null);
  }, [activeWorkspace.id]);

  // Wheel zoom / trackpad pan on canvas viewport
  function handleWheel(e: React.WheelEvent) {
    if (!viewportRef.current) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = viewportRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextZoom = Math.max(0.4, Math.min(1.6, Number((zoom * factor).toFixed(2))));
      const scaleRatio = nextZoom / zoom;
      setPan({
        x: Math.round(mouseX - (mouseX - pan.x) * scaleRatio),
        y: Math.round(mouseY - (mouseY - pan.y) * scaleRatio),
      });
      setZoom(nextZoom);
    } else {
      // Natural 2D canvas panning with wheel/trackpad
      setPan((prev) => ({
        x: Math.round(prev.x - e.deltaX),
        y: Math.round(prev.y - e.deltaY),
      }));
    }
  }

  function handleViewportPointerDown(e: React.PointerEvent) {
    if (!viewportRef.current) return;

    // Middle-click, Spacebar+drag, or Hand tool -> pan canvas
    if (e.button === 1 || spacePressed || tool === "hand") {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      panDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      return;
    }

    if (tool === "comment") {
      const rect = viewportRef.current.getBoundingClientRect();
      const worldX = Math.round((e.clientX - rect.left - pan.x) / zoom);
      const worldY = Math.round((e.clientY - rect.top - pan.y) / zoom);
      setDraftPinCoords({ x: worldX, y: worldY });
      return;
    }

    // Clicked empty background -> deselect & allow drag-to-pan effortlessly
    setSelectedId(null);
    setLinkingFromId(null);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  }

  function handleViewportPointerMove(e: React.PointerEvent) {
    if (panDragRef.current) {
      const p = panDragRef.current;
      setPan({
        x: Math.round(p.origPanX + (e.clientX - p.startX)),
        y: Math.round(p.origPanY + (e.clientY - p.startY)),
      });
      return;
    }

    if (dragNodeRef.current) {
      const d = dragNodeRef.current;
      const dx = (e.clientX - d.startX) / zoom;
      const dy = (e.clientY - d.startY) / zoom;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === d.nodeId
            ? {
                ...n,
                x: Math.round(d.origX + dx),
                y: Math.round(d.origY + dy),
              }
            : n,
        ),
      );
      return;
    }

    if (resizeNodeRef.current) {
      const r = resizeNodeRef.current;
      const dx = (e.clientX - r.startX) / zoom;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === r.nodeId
            ? { ...n, width: Math.max(240, Math.min(620, Math.round(r.origWidth + dx))) }
            : n,
        ),
      );
    }
  }

  function handleViewportPointerUp() {
    panDragRef.current = null;
    dragNodeRef.current = null;
    resizeNodeRef.current = null;
  }

  function onNodePointerDown(e: React.PointerEvent, node: TeamCanvasNode) {
    if (tool === "hand" || spacePressed) return;
    e.stopPropagation();

    if (linkingFromId && linkingFromId !== node.id) {
      setNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, connectedTo: linkingFromId } : n)),
      );
      setLinkingFromId(null);
      setSelectedId(node.id);
      return;
    }

    setSelectedId(node.id);
    if (tool !== "select") return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragNodeRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  }

  function onResizePointerDown(e: React.PointerEvent, node: TeamCanvasNode) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    resizeNodeRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      origWidth: node.width,
    };
  }

  function spawnNode(kind: TeamNodeKind) {
    const rect = viewportRef.current?.getBoundingClientRect();
    const centerWorldX = rect ? Math.round((rect.width * 0.35 - pan.x) / zoom) : 140;
    const centerWorldY = rect ? Math.round((rect.height * 0.25 - pan.y) / zoom) : 120;
    const stagger = (nodes.length % 4) * 28;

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
      x: centerWorldX + stagger,
      y: centerWorldY + stagger,
      width: kind === "council" ? 420 : kind === "sticky" ? 260 : 340,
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
          ? "Edit notes here and drag anywhere on the infinite team canvas."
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

  function duplicateNode(node: TeamCanvasNode) {
    const copy: TeamCanvasNode = {
      ...node,
      id: `tn-${Date.now()}`,
      x: node.x + 36,
      y: node.y + 36,
      title: `${node.title} (Copy)`,
    };
    setNodes((prev) => [...prev, copy]);
    setSelectedId(copy.id);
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

  const gridStep = 24 * zoom;

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex h-screen w-screen flex-col bg-[#fbfaff]"
          : "flex h-[calc(100vh-64px)] min-h-[600px] w-full flex-col bg-[#fbfaff]"
      }
    >
      {/* Top Figma-Style Workspace HUD */}
      <div className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dbee] bg-white/95 px-4 py-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#20182d] px-3 py-1 text-[11px] font-bold text-white">
            {activeWorkspace.name} · Canvas
          </span>

          {/* Quick 4-Section Switcher when in Fullscreen so user can jump cleanly */}
          {fullscreen && (
            <div className="hidden items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] p-0.5 sm:flex">
              {(
                [
                  ["dashboard", "Canvas"],
                  ["usage", "Usage"],
                  ["members", "Team Members"],
                  ["settings", "Settings"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key !== "dashboard") setFullscreen(false);
                    setActiveNav(key);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    key === "dashboard"
                      ? "bg-[#eee7fb] text-[#5c32a6]"
                      : "text-[#534b60] hover:text-[#20182d]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {linkingFromId && (
            <span className="animate-pulse rounded-full bg-[#5c32a6] px-3 py-1 text-[11px] font-bold text-white">
              Click any target card to connect... (Esc to cancel)
            </span>
          )}
        </div>

        {/* Center/Right: Figma Share Bar + Zoom + True Full Screen */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-2 py-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded-full p-1 hover:bg-[#eee7fb]"
            >
              <ZoomOut className="size-3.5" />
            </button>
            <span className="min-w-[40px] text-center font-mono text-[11.5px] font-bold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded-full p-1 hover:bg-[#eee7fb]"
            >
              <ZoomIn className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={fitToScreen}
              title="Fit all cards to screen"
              className="rounded-full p-1 text-[#5c32a6] hover:bg-[#eee7fb]"
            >
              <LocateFixed className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#5c32a6] px-3.5 py-1.5 text-[12px] font-bold text-white shadow-sm hover:opacity-90"
            title="Shortcut: F (Esc to exit)"
          >
            {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            {fullscreen ? "Exit Full Screen" : "Full Screen"}
          </button>
        </div>
      </div>

      {/* Share Bar strip */}
      <div className="z-20 border-b border-[#e2dbee] bg-white/80 px-3 py-1.5 backdrop-blur-sm">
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
            {
              id: "tv-1",
              label: "v3 · Added 3-model Council & Vault cards",
              time: "10m ago",
              author: "Indrajeet Kumar",
            },
            {
              id: "tv-2",
              label: "v2 · Riya ran Contrast Audit Chat",
              time: "35m ago",
              author: "Riya Sharma",
            },
          ]}
        />
      </div>

      {/* Infinite 2D Pan & Zoom Canvas Viewport */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        className={`relative flex-1 overflow-hidden select-none ${
          spacePressed || tool === "hand"
            ? "cursor-grab active:cursor-grabbing"
            : tool === "comment"
              ? "cursor-crosshair"
              : "cursor-default"
        }`}
        style={{
          backgroundImage: `radial-gradient(#d4c6eb ${Math.max(1, 1.3 * zoom)}px, transparent ${Math.max(1, 1.3 * zoom)}px)`,
          backgroundSize: `${gridStep}px ${gridStep}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          backgroundColor: "#fbfaff",
        }}
      >
        {/* Transformed World Layer */}
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="relative h-0 w-0"
        >
          {/* Dynamic SVG Connectors */}
          <svg
            aria-hidden="true"
            className="pointer-events-none overflow-visible"
            width="1"
            height="1"
          >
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
                  stroke="#9c7ed6"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              );
            })}
          </svg>

          {/* Live Teammate Cursors */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute z-30 flex items-center gap-1"
            animate={{ x: [640, 760, 680, 640], y: [300, 210, 330, 300] }}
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
            animate={{ x: [290, 370, 260, 290], y: [460, 405, 480, 460] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          >
            <MousePointer2 className="size-4 fill-emerald-500 text-white drop-shadow" />
            <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
              Aarav Mehta
            </span>
          </motion.div>

          {/* Draggable, Resizable, Linkable AI Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedId === node.id;
            return (
              <div
                key={node.id}
                onPointerDown={(e) => onNodePointerDown(e, node)}
                style={{ left: node.x, top: node.y, width: node.width }}
                className={`absolute z-20 rounded-[18px] border p-3.5 shadow-[0_14px_30px_-14px_rgba(32,24,45,0.22)] ${
                  COLOR_STYLES[node.color]
                } ${isSelected ? "ring-2 ring-[#5c32a6] shadow-[0_20px_40px_-14px_rgba(92,50,166,0.35)]" : ""}`}
              >
                {/* Floating Figma Selection Mini-Toolbar above selected node */}
                {isSelected && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute -top-10 left-0 flex items-center gap-1.5 rounded-full border border-[#d8cceb] bg-white px-2.5 py-1 shadow-lg"
                  >
                    {(["white", "lavender", "sky", "mint", "amber"] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, color: c } : x)),
                          )
                        }
                        aria-label={`Set color ${c}`}
                        className={`size-4 rounded-full border border-black/15 ${SWATCH_BG[c]} ${
                          node.color === c ? "ring-2 ring-[#5c32a6]" : ""
                        }`}
                      />
                    ))}
                    <div className="mx-0.5 h-4 w-px bg-[#e2dbee]" />
                    <button
                      type="button"
                      onClick={() => setLinkingFromId(node.id)}
                      title="Connect to another card"
                      className="rounded-full p-1 text-[#5c32a6] hover:bg-[#eee7fb]"
                    >
                      <Link2 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateNode(node)}
                      title="Duplicate card"
                      className="rounded-full p-1 text-[#534b60] hover:bg-[#eee7fb]"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNodes((prev) => prev.filter((x) => x.id !== node.id));
                        setSelectedId(null);
                      }}
                      title="Delete card"
                      className="rounded-full p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                )}

                {/* Node Header (Drag Handle + Editable Title) */}
                <div className="flex cursor-grab items-center justify-between gap-2 border-b border-black/10 pb-2 active:cursor-grabbing">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <GripHorizontal className="size-3.5 shrink-0 text-[#534b60]" />
                    <input
                      type="text"
                      value={node.title}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((x) =>
                            x.id === node.id ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                      className="min-w-0 flex-1 bg-transparent text-[11px] font-bold uppercase tracking-[1px] text-[#5c32a6] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Node Content */}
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
                        <input
                          type="number"
                          min={5}
                          max={120}
                          value={node.councilTimeLimit ?? 30}
                          onChange={(e) =>
                            setNodes((prev) =>
                              prev.map((x) =>
                                x.id === node.id
                                  ? { ...x, councilTimeLimit: Number(e.target.value) || 30 }
                                  : x,
                              ),
                            )
                          }
                          className="w-10 bg-transparent font-bold focus:outline-none"
                        />
                        s limit
                      </span>
                      <span>
                        Cap:{" "}
                        <input
                          type="number"
                          min={3}
                          max={100}
                          value={node.councilCreditCap ?? 15}
                          onChange={(e) =>
                            setNodes((prev) =>
                              prev.map((x) =>
                                x.id === node.id
                                  ? { ...x, councilCreditCap: Number(e.target.value) || 15 }
                                  : x,
                              ),
                            )
                          }
                          className="w-10 bg-transparent font-bold focus:outline-none"
                        />{" "}
                        cr
                      </span>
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
                      <div className="max-h-[85px] space-y-1 overflow-y-auto rounded-[10px] border border-[#e2dbee] bg-[#f9f8fc] p-2">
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

                {/* Width Resize Handle on right edge */}
                <div
                  onPointerDown={(e) => onResizePointerDown(e, node)}
                  title="Drag to resize card width"
                  className="absolute right-0 top-6 bottom-6 w-2 cursor-ew-resize rounded-full hover:bg-[#5c32a6]/30"
                />
              </div>
            );
          })}

          {/* Comment Pins */}
          {pins.map((pin) => (
            <div
              key={pin.id}
              style={{ left: pin.x, top: pin.y }}
              className="absolute z-30"
              onPointerDown={(e) => e.stopPropagation()}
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
                <div className="mt-1 w-56 rounded-[14px] border border-[#e2dbee] bg-white p-3 text-[12px] shadow-xl">
                  <p className="font-bold text-[#20182d]">{pin.author}</p>
                  <p className="mt-1 text-[#534b60]">{pin.text}</p>
                </div>
              )}
            </div>
          ))}

          {draftPinCoords && (
            <form
              onSubmit={handleSavePin}
              onPointerDown={(e) => e.stopPropagation()}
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

        {/* Floating Figma-Style Bottom Dock */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-4 left-1/2 z-40 flex max-w-[95%] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#d8cceb] bg-white/95 px-3 py-2 shadow-[0_20px_48px_-12px_rgba(32,24,45,0.28)] backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setTool("select")}
            title="Select / Move (V)"
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${
              tool === "select"
                ? "bg-[#5c32a6] text-white"
                : "bg-[#f9f8fc] text-[#20182d] hover:bg-[#eee7fb]"
            }`}
          >
            <MousePointer2 className="size-3.5" />
            Move
          </button>

          <button
            type="button"
            onClick={() => setTool("hand")}
            title="Pan Canvas (H or Space+Drag)"
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${
              tool === "hand"
                ? "bg-[#5c32a6] text-white"
                : "bg-[#f9f8fc] text-[#20182d] hover:bg-[#eee7fb]"
            }`}
          >
            <Hand className="size-3.5" />
            Pan
          </button>

          <div className="mx-0.5 h-5 w-px bg-[#e2dbee]" />

          <button
            type="button"
            onClick={() => spawnNode("chat")}
            className="inline-flex items-center gap-1 rounded-full bg-[#eee7fb] px-3 py-1.5 text-[11.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
          >
            <MessageSquare className="size-3.5" />
            + Chat
          </button>

          <button
            type="button"
            onClick={() => spawnNode("council")}
            className="inline-flex items-center gap-1 rounded-full bg-[#eee7fb] px-3 py-1.5 text-[11.5px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
          >
            <Scale className="size-3.5" />
            + 3-Model Council
          </button>

          <button
            type="button"
            onClick={() => spawnNode("ai_team")}
            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-[11.5px] font-bold text-sky-700 hover:bg-sky-100"
          >
            <Users2 className="size-3.5" />
            + 2-Model Team
          </button>

          <button
            type="button"
            onClick={() => spawnNode("task")}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <GitBranch className="size-3.5" />
            + Task
          </button>

          <button
            type="button"
            onClick={() => spawnNode("vault")}
            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-[11.5px] font-bold text-amber-800 hover:bg-amber-100"
          >
            <KeyRound className="size-3.5" />
            + API Vault
          </button>

          <button
            type="button"
            onClick={() => spawnNode("sticky")}
            className="inline-flex items-center gap-1 rounded-full bg-[#f9f8fc] px-3 py-1.5 text-[11.5px] font-bold text-[#20182d] hover:bg-[#eee7fb]"
          >
            <StickyNote className="size-3.5 text-[#5c32a6]" />
            + Sticky
          </button>

          <button
            type="button"
            onClick={() => spawnNode("frame")}
            className="inline-flex items-center gap-1 rounded-full bg-[#f9f8fc] px-3 py-1.5 text-[11.5px] font-bold text-[#20182d] hover:bg-[#eee7fb]"
          >
            <Frame className="size-3.5 text-[#5c32a6]" />
            + Frame
          </button>

          <button
            type="button"
            onClick={() => setTool((t) => (t === "comment" ? "select" : "comment"))}
            title="Pin Comment (C)"
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${
              tool === "comment"
                ? "bg-[#145aaf] text-white"
                : "bg-[#f9f8fc] text-[#20182d] hover:bg-[#eee7fb]"
            }`}
          >
            <MessageCircle className="size-3.5" />
            {tool === "comment" ? "Click Canvas..." : "Comment"}
          </button>
        </div>
      </div>
    </div>
  );
}
