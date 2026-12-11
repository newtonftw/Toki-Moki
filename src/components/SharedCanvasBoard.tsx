import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  MousePointer2,
  StickyNote,
  Sparkles,
  Frame,
  MessageCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  Send,
  GripHorizontal,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { AccessSource, SharedComment } from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
} from "../utils/format";

export type CanvasNodeKind = "ai_card" | "sticky" | "frame";
export type CanvasColor = "white" | "lavender" | "sky" | "mint" | "amber";

export interface CanvasNode {
  id: string;
  workspaceId: string;
  kind: CanvasNodeKind;
  title: string;
  body: string;
  modelRef?: string;
  accessSource?: AccessSource;
  color: CanvasColor;
  x: number;
  y: number;
  width: number;
  author: string;
  connectedTo?: string;
}

export interface CanvasPin {
  id: string;
  workspaceId: string;
  x: number;
  y: number;
  author: string;
  initials: string;
  color: string;
  text: string;
  resolved: boolean;
}

const INITIAL_NODES: CanvasNode[] = [
  // Team Workspace (ws-team) Figma-like canvas
  {
    id: "cn-team-frame",
    workspaceId: "ws-team",
    kind: "frame",
    title: "Q4 Sprint · Architecture & Design Review",
    body: "Shared artboard for Acme Design Team. Drag cards, drop AI prompts, or pin comments.",
    color: "lavender",
    x: 36,
    y: 36,
    width: 310,
    author: "Indrajeet Kumar",
  },
  {
    id: "cn-team-ai-1",
    workspaceId: "ws-team",
    kind: "ai_card",
    title: "Accessibility Contrast Audit",
    body: "Using #20182d on #f9f8fc yields >14:1 contrast (AAA). Muted #534b60 on #eee7fb holds 5.8:1 (AA Pass).",
    modelRef: "anthropic:claude-sonnet-4",
    accessSource: "team_byok",
    color: "white",
    x: 400,
    y: 44,
    width: 320,
    author: "Riya Sharma",
    connectedTo: "cn-team-frame",
  },
  {
    id: "cn-team-sticky-1",
    workspaceId: "ws-team",
    kind: "sticky",
    title: "Design Note · Key Security",
    body: "Team-managed keys stay encrypted server-side. Members see attribution only, never secrets.",
    color: "sky",
    x: 220,
    y: 255,
    width: 260,
    author: "Aarav Mehta",
    connectedTo: "cn-team-ai-1",
  },
  {
    id: "cn-team-sticky-2",
    workspaceId: "ws-team",
    kind: "sticky",
    title: "Action Item",
    body: "Re-run 3-model AI Council with Model C's refined ledger prompt before Friday.",
    color: "amber",
    x: 540,
    y: 250,
    width: 250,
    author: "Riya Sharma",
    connectedTo: "cn-team-ai-1",
  },
  // Personal Workspace (ws-personal)
  {
    id: "cn-pers-1",
    workspaceId: "ws-personal",
    kind: "ai_card",
    title: "Six-Hour Credit Ledger Notes",
    body: "Reserve estimated credits atomically before streaming; settle actual tokens & release unused balance.",
    modelRef: "anthropic:claude-sonnet-4",
    accessSource: "platform",
    color: "white",
    x: 48,
    y: 48,
    width: 320,
    author: "Indrajeet Kumar",
  },
  {
    id: "cn-pers-2",
    workspaceId: "ws-personal",
    kind: "sticky",
    title: "Personal Sandbox Idea",
    body: "Test 429 quota fallback consent modal before inviting beta users.",
    color: "mint",
    x: 420,
    y: 90,
    width: 260,
    author: "Indrajeet Kumar",
    connectedTo: "cn-pers-1",
  },
  // Client Workspace (ws-client)
  {
    id: "cn-cli-1",
    workspaceId: "ws-client",
    kind: "ai_card",
    title: "FinPulse EU-Residency Review",
    body: "Client B disclosures checked with Mistral Large (Team-managed key). Personal keys isolated.",
    modelRef: "mistral:mistral-large",
    accessSource: "team_byok",
    color: "white",
    x: 48,
    y: 48,
    width: 330,
    author: "Indrajeet Kumar",
  },
];

const INITIAL_PINS: CanvasPin[] = [
  {
    id: "pin-1",
    workspaceId: "ws-team",
    x: 690,
    y: 72,
    author: "Riya Sharma",
    initials: "RS",
    color: "#0ea5e9",
    text: "Contrast ratio verified on mobile cards too!",
    resolved: false,
  },
  {
    id: "pin-2",
    workspaceId: "ws-team",
    x: 445,
    y: 285,
    author: "Aarav Mehta",
    initials: "AM",
    color: "#10b981",
    text: "Let's keep this note pinned for onboarding.",
    resolved: false,
  },
];

const COLOR_STYLES: Record<CanvasColor, string> = {
  white: "bg-white border-[#d8cceb]",
  lavender: "bg-[#eee7fb] border-[#c4b5fd]",
  sky: "bg-sky-50 border-sky-200",
  mint: "bg-emerald-50 border-emerald-200",
  amber: "bg-amber-50 border-amber-200",
};

type ToolMode = "select" | "comment" | "ai";

export default function SharedCanvasBoard({
  onAddExternalComment,
}: {
  onAddExternalComment?: (c: SharedComment) => void;
}) {
  const { activeWorkspace, permittedModels, recordCreditLifecycle } = useWorkspace();

  const [allNodes, setAllNodes] = useState<CanvasNode[]>(INITIAL_NODES);
  const [allPins, setAllPins] = useState<CanvasPin[]>(INITIAL_PINS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolMode>("select");
  const [zoom, setZoom] = useState<number>(1);
  const [stickyColor, setStickyColor] = useState<CanvasColor>("amber");

  // AI prompt composer inside Canvas
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiModelRef, setAiModelRef] = useState(
    permittedModels[0]?.modelRef ?? "anthropic:claude-sonnet-4",
  );
  const [openPinId, setOpenPinId] = useState<string | null>(null);
  const [draftPinCoords, setDraftPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [draftPinText, setDraftPinText] = useState("");

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const nodes = allNodes.filter((n) => n.workspaceId === activeWorkspace.id);
  const pins = allPins.filter((p) => p.workspaceId === activeWorkspace.id);

  useEffect(() => {
    setSelectedId(null);
    setDraftPinCoords(null);
    setOpenPinId(null);
  }, [activeWorkspace.id]);

  function handleNodePointerDown(e: React.PointerEvent, node: CanvasNode) {
    if (tool !== "select") return;
    e.stopPropagation();
    setSelectedId(node.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  }

  function handleNodePointerMove(e: React.PointerEvent) {
    const drag = dragStateRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startClientX) / zoom;
    const dy = (e.clientY - drag.startClientY) / zoom;
    setAllNodes((prev) =>
      prev.map((n) =>
        n.id === drag.nodeId
          ? {
              ...n,
              x: Math.max(12, Math.round(drag.origX + dx)),
              y: Math.max(12, Math.round(drag.origY + dy)),
            }
          : n,
      ),
    );
  }

  function handleNodePointerUp() {
    dragStateRef.current = null;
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

  function addStickyNode(color: CanvasColor) {
    const offset = (nodes.length % 5) * 32;
    const newNode: CanvasNode = {
      id: `cn-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      kind: "sticky",
      title: "Team Sticky Note",
      body: "Double-click or edit text in your next iteration. Drag anywhere on the canvas.",
      color,
      x: 100 + offset,
      y: 120 + offset,
      width: 250,
      author: "Indrajeet Kumar",
    };
    setAllNodes((prev) => [...prev, newNode]);
    setSelectedId(newNode.id);
    setTool("select");
  }

  function addFrameNode() {
    const offset = (nodes.length % 4) * 36;
    const newNode: CanvasNode = {
      id: `cn-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      kind: "frame",
      title: "New Section Frame",
      body: "Group related AI responses, user flows, and team decisions here.",
      color: "lavender",
      x: 60 + offset,
      y: 60 + offset,
      width: 320,
      author: "Indrajeet Kumar",
    };
    setAllNodes((prev) => [...prev, newNode]);
    setSelectedId(newNode.id);
    setTool("select");
  }

  function handleRunCanvasAI(e: React.FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const spec = permittedModels.find((m) => m.modelRef === aiModelRef) ?? permittedModels[0];
    const src: AccessSource = activeWorkspace.type === "personal" ? "platform" : "team_byok";
    const ans = generateSimulatedAnswer(aiPrompt, spec.name, src, activeWorkspace.name);

    const newNode: CanvasNode = {
      id: `cn-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      kind: "ai_card",
      title: aiPrompt.slice(0, 40),
      body: ans,
      modelRef: spec.modelRef,
      accessSource: src,
      color: "white",
      x: 80 + (nodes.length % 4) * 45,
      y: 70 + (nodes.length % 4) * 35,
      width: 330,
      author: "Indrajeet Kumar",
      connectedTo: selectedId ?? undefined,
    };

    setAllNodes((prev) => [...prev, newNode]);
    setSelectedId(newNode.id);
    setAiPrompt("");
    setTool("select");

    recordCreditLifecycle({
      modelRef: spec.modelRef,
      accessSource: src,
      reservedCredits: src === "platform" ? spec.creditCostPer1k + 1 : 0,
      actualCredits: src === "platform" ? spec.creditCostPer1k : 0,
      tokens: 260,
      estimatedCostInr: src === "platform" ? 0 : 0.21,
      latencyMs: 840,
      reference: "Shared Canvas AI Card",
    });
  }

  function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    if (!draftPinCoords || !draftPinText.trim()) return;
    const newPin: CanvasPin = {
      id: `pin-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      x: draftPinCoords.x,
      y: draftPinCoords.y,
      author: "Indrajeet Kumar",
      initials: "IK",
      color: "#5c32a6",
      text: draftPinText.trim(),
      resolved: false,
    };
    setAllPins((prev) => [...prev, newPin]);
    onAddExternalComment?.({
      id: newPin.id,
      author: newPin.author,
      initials: newPin.initials,
      color: newPin.color,
      target: `Canvas (${newPin.x}, ${newPin.y})`,
      text: newPin.text,
      time: "Just now",
      resolved: false,
    });
    setDraftPinCoords(null);
    setDraftPinText("");
    setTool("select");
  }

  function deleteNode(id: string) {
    setAllNodes((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function updateNodeBody(id: string, body: string) {
    setAllNodes((prev) => prev.map((n) => (n.id === id ? { ...n, body } : n)));
  }

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[#d8cceb] bg-[#fbfaff] shadow-[0_18px_40px_-16px_rgba(32,24,45,0.18)]">
      {/* Canvas Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dbee] bg-white/90 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#20182d] px-3 py-1 text-[11px] font-bold text-white">
            Interactive Canvas · {activeWorkspace.name}
          </span>
          <span className="text-[12px] text-[#534b60]">
            Drag cards freely · {nodes.length} nodes · {pins.length} comment pins
          </span>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#20182d] hover:bg-[#eee7fb]"
          >
            <ZoomOut className="size-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-[12px] font-bold text-[#20182d]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#20182d] hover:bg-[#eee7fb]"
          >
            <ZoomIn className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="flex size-7 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#534b60] hover:bg-[#eee7fb]"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Inline AI Prompt Drawer when AI tool active */}
      {tool === "ai" && (
        <form
          onSubmit={handleRunCanvasAI}
          className="flex flex-wrap items-center gap-2 border-b border-[#d8cceb] bg-[#eee7fb]/90 px-4 py-3"
        >
          <Sparkles className="size-4 text-[#5c32a6]" />
          <select
            value={aiModelRef}
            onChange={(e) => setAiModelRef(e.target.value)}
            className="rounded-full border border-[#d8cceb] bg-white px-3 py-1.5 text-[12px] font-bold text-[#20182d]"
          >
            {permittedModels.map((m) => (
              <option key={m.modelRef} value={m.modelRef}>
                {m.providerName} · {m.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Generate an AI card directly onto this shared canvas..."
            className="min-w-[200px] flex-1 rounded-full border border-[#d8cceb] bg-white px-4 py-1.5 text-[13px] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-[#5c32a6] px-4 py-1.5 text-[12px] font-bold text-white"
          >
            <Send className="size-3" />
            Add AI Card
          </button>
        </form>
      )}

      {/* Dotted Interactive Artboard */}
      <div className="relative h-[540px] w-full overflow-auto">
        <div
          ref={boardRef}
          onClick={handleBoardClick}
          className={`relative min-h-[540px] min-w-[920px] origin-top-left transition-transform ${
            tool === "comment" ? "cursor-crosshair" : "cursor-default"
          }`}
          style={{
            transform: `scale(${zoom})`,
            backgroundImage: "radial-gradient(#d8cceb 1.2px, transparent 1.2px)",
            backgroundSize: "20px 20px",
            backgroundColor: "#fbfaff",
          }}
        >
          {/* SVG Connector Lines between linked cards */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {nodes.map((node) => {
              if (!node.connectedTo) return null;
              const parent = nodes.find((p) => p.id === node.connectedTo);
              if (!parent) return null;
              const x1 = parent.x + parent.width / 2;
              const y1 = parent.y + 60;
              const x2 = node.x + node.width / 2;
              const y2 = node.y + 40;
              const mx = (x1 + x2) / 2;
              return (
                <path
                  key={`link-${node.id}`}
                  d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke="#b79fe0"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
              );
            })}
          </svg>

          {/* Animated Live Multiplayer Cursors (Team / Client workspaces) */}
          {activeWorkspace.type !== "personal" && (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute z-30 flex items-center gap-1"
                animate={{ x: [470, 560, 490, 470], y: [180, 140, 225, 180] }}
                transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
              >
                <MousePointer2 className="size-4 fill-sky-500 text-white drop-shadow" />
                <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  Riya Sharma
                </span>
              </motion.div>

              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute z-30 flex items-center gap-1"
                animate={{ x: [230, 290, 210, 230], y: [360, 310, 330, 360] }}
                transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
              >
                <MousePointer2 className="size-4 fill-emerald-500 text-white drop-shadow" />
                <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  Aarav Mehta
                </span>
              </motion.div>
            </>
          )}

          {/* Draggable Canvas Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedId === node.id;
            return (
              <div
                key={node.id}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                onPointerMove={handleNodePointerMove}
                onPointerUp={handleNodePointerUp}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.width,
                }}
                className={`absolute z-20 select-none rounded-[18px] border p-3.5 shadow-[0_12px_28px_-14px_rgba(32,24,45,0.22)] transition-shadow ${
                  COLOR_STYLES[node.color]
                } ${isSelected ? "ring-2 ring-[#5c32a6] shadow-[0_18px_36px_-12px_rgba(92,50,166,0.35)]" : ""}`}
              >
                {/* Drag Handle Header */}
                <div className="flex cursor-grab items-center justify-between gap-2 border-b border-black/10 pb-2 active:cursor-grabbing">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <GripHorizontal className="size-3.5 shrink-0 text-[#534b60]" />
                    <span className="truncate text-[10.5px] font-bold uppercase tracking-[1.1px] text-[#5c32a6]">
                      {node.kind === "frame"
                        ? "Section Frame"
                        : node.kind === "ai_card"
                          ? "AI Output Card"
                          : "Sticky Note"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteNode(node.id)}
                    aria-label="Remove node"
                    className="rounded-full p-1 text-[#534b60] hover:bg-black/5 hover:text-rose-600"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>

                <h3 className="mt-2 text-[14px] font-bold text-[#20182d]">{node.title}</h3>

                {node.modelRef && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#f0ebf8] px-2 py-0.5 text-[10px] font-bold text-[#5c32a6]">
                      {node.modelRef}
                    </span>
                    {node.accessSource && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${credentialBadgeClasses(
                          node.accessSource,
                        )}`}
                      >
                        {credentialLabel(node.accessSource)}
                      </span>
                    )}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={node.body}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => updateNodeBody(node.id, e.target.value)}
                  className="mt-2 w-full resize-none rounded-[10px] bg-black/[0.025] p-2 text-[12.5px] leading-[18px] text-[#20182d] focus:bg-white focus:outline-none"
                />

                <p className="mt-1.5 text-[10.5px] font-medium text-[#534b60]">
                  Added by {node.author}
                </p>
              </div>
            );
          })}

          {/* Figma Comment Pins */}
          {pins.map((pin) => (
            <div
              key={pin.id}
              style={{ left: pin.x, top: pin.y }}
              className="absolute z-30"
              onClick={(e) => {
                e.stopPropagation();
                setOpenPinId((prev) => (prev === pin.id ? null : pin.id));
              }}
            >
              <button
                type="button"
                className="flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full rounded-bl-none border-2 border-white text-[10px] font-bold text-white shadow-md transition-transform hover:scale-110"
                style={{ backgroundColor: pin.color }}
                title={`${pin.author}: ${pin.text}`}
              >
                {pin.initials}
              </button>

              {openPinId === pin.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1 w-56 rounded-[16px] border border-[#e2dbee] bg-white p-3 text-[12px] shadow-xl"
                >
                  <p className="font-bold text-[#20182d]">{pin.author}</p>
                  <p className="mt-1 text-[#534b60]">{pin.text}</p>
                </div>
              )}
            </div>
          ))}

          {/* Draft Comment Pin Form */}
          {draftPinCoords && (
            <form
              onSubmit={handleSavePin}
              onClick={(e) => e.stopPropagation()}
              style={{ left: draftPinCoords.x, top: draftPinCoords.y }}
              className="absolute z-40 w-60 rounded-[16px] border border-[#5c32a6] bg-white p-3 shadow-2xl"
            >
              <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                Pin Comment Here
              </p>
              <input
                autoFocus
                type="text"
                value={draftPinText}
                onChange={(e) => setDraftPinText(e.target.value)}
                placeholder="Write a comment..."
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

      {/* Figma-Style Bottom Floating Action Dock */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#e2dbee] bg-white/95 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setTool("select")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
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
          onClick={() => setTool((t) => (t === "ai" ? "select" : "ai"))}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
            tool === "ai"
              ? "bg-[#5c32a6] text-white"
              : "border border-[#e2dbee] bg-[#eee7fb] text-[#5c32a6]"
          }`}
        >
          <Sparkles className="size-3.5" />
          + AI Card
        </button>

        <div className="flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] p-0.5">
          <button
            type="button"
            onClick={() => addStickyNode(stickyColor)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold text-[#20182d] hover:bg-white"
          >
            <StickyNote className="size-3.5 text-[#5c32a6]" />
            + Sticky
          </button>
          {(["amber", "sky", "mint", "lavender"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setStickyColor(c);
                addStickyNode(c);
              }}
              aria-label={`Add ${c} sticky note`}
              className={`size-4 rounded-full border border-black/15 ${
                c === "amber"
                  ? "bg-amber-300"
                  : c === "sky"
                    ? "bg-sky-300"
                    : c === "mint"
                      ? "bg-emerald-300"
                      : "bg-[#c4b5fd]"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={addFrameNode}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3.5 py-1.5 text-[12px] font-bold text-[#20182d] hover:bg-[#eee7fb]"
        >
          <Frame className="size-3.5 text-[#5c32a6]" />
          + Frame
        </button>

        <button
          type="button"
          onClick={() => setTool((t) => (t === "comment" ? "select" : "comment"))}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
            tool === "comment"
              ? "bg-[#145aaf] text-white"
              : "border border-[#e2dbee] bg-[#f9f8fc] text-[#20182d]"
          }`}
        >
          <MessageCircle className="size-3.5" />
          {tool === "comment" ? "Click Canvas to Pin..." : "Pin Comment"}
        </button>
      </div>
    </div>
  );
}
