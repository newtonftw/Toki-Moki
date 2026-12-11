import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Share2,
  Link2,
  Check,
  MessageCircle,
  Send,
  CheckCircle2,
  History,
  Lock,
  Globe,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { SharePermission, SharedComment } from "../types/workspace";

const COLLABORATORS = [
  { name: "Indrajeet Kumar", initials: "IK", color: "#5c32a6", activity: "Editing canvas" },
  { name: "Riya Sharma", initials: "RS", color: "#0ea5e9", activity: "Reviewing Model B" },
  { name: "Aarav Mehta", initials: "AM", color: "#10b981", activity: "Online" },
] as const;

type FigmaShareBarProps = {
  resourceTitle: string;
  comments: SharedComment[];
  onAddComment: (target: string, text: string) => void;
  onToggleResolveComment: (id: string) => void;
  versions?: Array<{ id: string; label: string; time: string; author: string }>;
  onRestoreVersion?: (id: string) => void;
  targetOptions?: string[];
};

/**
 * Figma-style multiplayer collaboration bar:
 * - Live collaborator avatar stack with presence tooltips
 * - Share button -> Link copy, workspace access scope ("Can edit" / "Can view"), email invite
 * - Comment pins drawer (add, reply/resolve)
 * - Version history snapshots
 */
export default function FigmaShareBar({
  resourceTitle,
  comments,
  onAddComment,
  onToggleResolveComment,
  versions = [],
  onRestoreVersion,
  targetOptions = ["General Canvas", "Model A", "Model B", "Model C (Better Prompt)"],
}: FigmaShareBarProps) {
  const { activeWorkspace } = useWorkspace();
  const [shareOpen, setShareOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [workspaceAccess, setWorkspaceAccess] = useState<SharePermission>("edit");
  const [linkScope, setLinkScope] = useState<"workspace" | "anyone">("workspace");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePerm, setInvitePerm] = useState<SharePermission>("edit");
  const [invitedList, setInvitedList] = useState<Array<{ email: string; perm: SharePermission }>>([
    { email: "riya@acmedesign.in", perm: "edit" },
    { email: "aarav@acmedesign.in", perm: "view" },
  ]);

  const [commentTarget, setCommentTarget] = useState(targetOptions[0] ?? "General Canvas");
  const [commentText, setCommentText] = useState("");

  const unresolvedCount = comments.filter((c) => !c.resolved).length;

  function handleCopyLink() {
    const url = `${window.location.origin}/?ws=${activeWorkspace.id}&doc=${encodeURIComponent(resourceTitle)}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInvitedList((prev) => [...prev, { email: inviteEmail.trim(), perm: invitePerm }]);
    setInviteEmail("");
  }

  function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(commentTarget, commentText.trim());
    setCommentText("");
  }

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc]/95 px-4 py-2.5">
      {/* Left: File / Canvas breadcrumb + Live Collaborators (Figma multiplayer stack) */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center -space-x-2">
          {COLLABORATORS.map((col) => (
            <div
              key={col.initials}
              title={`${col.name} · ${col.activity}`}
              className="relative flex size-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow-sm"
              style={{ backgroundColor: col.color }}
            >
              {col.initials}
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-400" />
            </div>
          ))}
        </div>
        <div className="text-[12px]">
          <p className="font-bold text-[#20182d]">{resourceTitle}</p>
          <p className="text-[#534b60]">
            {activeWorkspace.type === "personal"
              ? "Private draft · Share to collaborate like Figma"
              : `${COLLABORATORS.length} active in ${activeWorkspace.name}`}
          </p>
        </div>
      </div>

      {/* Right: Figma-like Comment pins, Version History, Share button */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setCommentsOpen((v) => !v);
            setHistoryOpen(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
            commentsOpen
              ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
              : "border-[#e2dbee] bg-white text-[#20182d] hover:bg-[#eee7fb]/60"
          }`}
        >
          <MessageCircle className="size-3.5" />
          Comments
          {unresolvedCount > 0 && (
            <span className="rounded-full bg-[#5c32a6] px-1.5 py-0.2 text-[10px] text-white">
              {unresolvedCount}
            </span>
          )}
        </button>

        {versions.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setHistoryOpen((v) => !v);
              setCommentsOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
              historyOpen
                ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
                : "border-[#e2dbee] bg-white text-[#20182d] hover:bg-[#eee7fb]/60"
            }`}
          >
            <History className="size-3.5" />
            Versions ({versions.length})
          </button>
        )}

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#145aaf] px-4 py-1.5 text-[12px] font-bold text-white shadow-sm transition-opacity hover:opacity-90"
        >
          <Share2 className="size-3.5" />
          Share
        </button>
      </div>

      {/* Comments Popover / Pin Thread */}
      <AnimatePresence>
        {commentsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute right-0 top-full z-40 mt-2 w-full max-w-[380px] rounded-[22px] border border-[#e2dbee] bg-white p-4 shadow-[0_24px_50px_-12px_rgba(32,24,45,0.24)]"
          >
            <div className="flex items-center justify-between border-b border-[#e2dbee] pb-2.5">
              <p className="text-[12px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                Pinned Comments (Figma-style)
              </p>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                className="text-[12px] font-bold text-[#534b60] hover:text-[#20182d]"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 max-h-[220px] space-y-2 overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <p className="py-4 text-center text-[12px] text-[#534b60]">
                  No pinned comments yet. Drop a pin on any model output below.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-[14px] border p-2.5 text-[12.5px] ${
                      c.resolved
                        ? "border-emerald-200 bg-emerald-50/50 opacity-75"
                        : "border-[#e2dbee] bg-[#f9f8fc]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex size-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: c.color }}
                        >
                          {c.initials}
                        </span>
                        <span className="font-bold text-[#20182d]">{c.author}</span>
                        <span className="rounded-full bg-[#eee7fb] px-2 py-0.5 text-[10px] font-bold text-[#5c32a6]">
                          @{c.target}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleResolveComment(c.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        <CheckCircle2 className="size-3" />
                        {c.resolved ? "Reopen" : "Resolve"}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[#20182d]">{c.text}</p>
                    <p className="mt-1 text-[10.5px] text-[#534b60]">{c.time}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostComment} className="mt-3 space-y-2 border-t border-[#e2dbee] pt-3">
              <select
                value={commentTarget}
                onChange={(e) => setCommentTarget(e.target.value)}
                className="w-full rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[11.5px] font-bold text-[#5c32a6]"
              >
                {targetOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    Pin to: {opt}
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add comment or @mention..."
                  className="min-w-0 flex-1 rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1.5 text-[12.5px] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-full bg-[#5c32a6] px-3 py-1.5 text-white"
                >
                  <Send className="size-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Version History Popover */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute right-0 top-full z-40 mt-2 w-full max-w-[340px] rounded-[22px] border border-[#e2dbee] bg-white p-4 shadow-[0_24px_50px_-12px_rgba(32,24,45,0.24)]"
          >
            <div className="flex items-center justify-between border-b border-[#e2dbee] pb-2">
              <p className="text-[12px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
                Version History
              </p>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-[12px] font-bold text-[#534b60]"
              >
                ✕
              </button>
            </div>
            <div className="mt-2.5 max-h-[220px] space-y-2 overflow-y-auto">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-2 rounded-[14px] border border-[#e2dbee] bg-[#f9f8fc] p-2.5 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#20182d]">{v.label}</p>
                    <p className="text-[11px] text-[#534b60]">
                      {v.author} · {v.time}
                    </p>
                  </div>
                  {onRestoreVersion && (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreVersion(v.id);
                        setHistoryOpen(false);
                      }}
                      className="shrink-0 rounded-full border border-[#d8cceb] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5c32a6] hover:bg-[#eee7fb]"
                    >
                      Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Figma-Style Share Modal */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShareOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] rounded-[24px] border border-white/20 bg-[#080810]/92 p-6 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#38bdf8]">
                    Figma-Style Shared Workspace
                  </p>
                  <h3 className="text-[18px] font-bold">Share “{resourceTitle}”</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  className="flex size-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 hover:bg-white/15"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleInvite} className="mt-4 flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Invite teammate by email..."
                  className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[13px] text-white placeholder:text-white/45 focus:outline-none"
                />
                <select
                  value={invitePerm}
                  onChange={(e) => setInvitePerm(e.target.value as SharePermission)}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[12px] font-bold text-white"
                >
                  <option value="edit" className="text-black">Can edit</option>
                  <option value="view" className="text-black">Can view</option>
                </select>
                <button
                  type="submit"
                  className="rounded-full bg-[#145aaf] px-4 py-2 text-[12.5px] font-bold text-white"
                >
                  Invite
                </button>
              </form>

              <div className="mt-4 space-y-2 rounded-[16px] border border-white/15 bg-white/[0.05] p-3.5 text-[12.5px]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {linkScope === "workspace" ? (
                      <Lock className="size-4 text-[#c084fc]" />
                    ) : (
                      <Globe className="size-4 text-emerald-300" />
                    )}
                    <select
                      value={linkScope}
                      onChange={(e) => setLinkScope(e.target.value as "workspace" | "anyone")}
                      className="bg-transparent font-bold text-white focus:outline-none"
                    >
                      <option value="workspace" className="text-black">
                        Anyone in {activeWorkspace.name}
                      </option>
                      <option value="anyone" className="text-black">
                        Anyone with the link
                      </option>
                    </select>
                  </div>
                  <select
                    value={workspaceAccess}
                    onChange={(e) => setWorkspaceAccess(e.target.value as SharePermission)}
                    className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11.5px] font-bold"
                  >
                    <option value="edit" className="text-black">can edit</option>
                    <option value="view" className="text-black">can view</option>
                  </select>
                </div>

                <div className="border-t border-white/10 pt-2 space-y-1.5">
                  {invitedList.map((inv, idx) => (
                    <div key={idx} className="flex items-center justify-between text-white/80">
                      <span>{inv.email}</span>
                      <span className="text-[11px] font-semibold text-white/60">
                        can {inv.perm}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-[11.5px] text-white/65">
                  Shared links keep workspace API key secrets hidden.
                </p>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-[#20182d]"
                >
                  {copied ? <Check className="size-3.5 text-emerald-600" /> : <Link2 className="size-3.5" />}
                  {copied ? "Link Copied!" : "Copy link"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
