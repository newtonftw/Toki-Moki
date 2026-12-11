import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Menu, Sparkles, Clock } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  credentialBadgeClasses,
  credentialLabel,
  formatLocalTime,
  workspaceBadgeClasses,
} from "../utils/format";

export default function TopBar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    activeWorkspace,
    permittedModels,
    selectedModelRef,
    setSelectedModelRef,
    selectedAccessSource,
    notifications,
    markAllNotificationsRead,
    setActiveNav,
  } = useWorkspace();

  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="site-nav-bg sticky top-0 z-30 border-b border-[#e2dbee] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: mobile menu + current workspace context */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#20182d] hover:bg-[#eee7fb] lg:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-[15px] font-bold tracking-[-0.3px] text-[#20182d]">
                {activeWorkspace.name}
              </span>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[1.1px] ${workspaceBadgeClasses(
                  activeWorkspace.type,
                )}`}
              >
                {activeWorkspace.badgeLabel}
              </span>
            </div>
            <p className="hidden truncate text-[12px] text-[#534b60] sm:block">
              {activeWorkspace.environmentNote}
            </p>
          </div>
        </div>

        {/* Right: collaborators, model selector, usage indicator, notifications, profile */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Figma-style Collaborator Presence Stack */}
          {activeWorkspace.type !== "personal" && (
            <div
              className="hidden items-center -space-x-1.5 sm:flex"
              title="Active teammates in this shared workspace"
            >
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#5c32a6] text-[10px] font-bold text-white">
                IK
              </span>
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-sky-500 text-[10px] font-bold text-white">
                RS
              </span>
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[10px] font-bold text-white">
                AM
              </span>
            </div>
          )}

          {/* Quick Model + Credential Source selector */}
          <div className="hidden items-center gap-2 rounded-[100px] border border-[#e2dbee] bg-white/90 py-1 pl-3 pr-2 md:flex">
            <Sparkles className="size-3.5 text-[#5c32a6]" />
            <select
              aria-label="Active workspace model"
              value={selectedModelRef}
              onChange={(e) => setSelectedModelRef(e.target.value)}
              className="bg-transparent text-[13px] font-semibold text-[#20182d] focus:outline-none"
            >
              {permittedModels.map((m) => (
                <option key={m.modelRef} value={m.modelRef}>
                  {m.providerName} · {m.name}
                </option>
              ))}
            </select>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${credentialBadgeClasses(
                selectedAccessSource,
              )}`}
            >
              {credentialLabel(selectedAccessSource)}
            </span>
          </div>

          {/* 6-hour Usage Indicator */}
          <button
            type="button"
            onClick={() => setActiveNav("usage")}
            className="flex items-center gap-2 rounded-[100px] border border-[#e2dbee] bg-[#eee7fb]/75 px-3 py-1.5 text-[12px] font-bold text-[#5c32a6] transition-colors hover:bg-[#eee7fb]"
            title="View six-hour credit ledger and limits"
          >
            <span>
              {activeWorkspace.platformCreditsRemaining}/{activeWorkspace.platformCreditsTotal} cr
            </span>
            <span className="hidden items-center gap-1 text-[11px] font-medium text-[#534b60] xl:inline-flex">
              <Clock className="size-3" />
              {formatLocalTime(activeWorkspace.nextRefreshIso)}
            </span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative flex size-9 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#20182d] transition-colors hover:bg-[#eee7fb]"
            >
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#8b5cf6]" />
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 z-40 mt-2 w-[310px] rounded-[22px] border border-[#e2dbee] bg-white/95 p-3.5 shadow-[0_24px_50px_-12px_rgba(32,24,45,0.24)] backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                      Workspace Alerts
                    </p>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-[#534b60] hover:text-[#20182d]"
                    >
                      Mark read
                    </button>
                  </div>
                  <div className="mt-2.5 flex max-h-[260px] flex-col gap-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-[12px] text-[#534b60]">
                        No alerts in this workspace.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-[14px] border p-2.5 ${
                            n.kind === "warning"
                              ? "border-amber-200 bg-amber-50/70"
                              : "border-[#e2dbee] bg-[#f9f8fc]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-bold text-[#20182d]">{n.title}</p>
                            <span className="text-[10px] text-[#534b60]">{n.time}</span>
                          </div>
                          <p className="mt-1 text-[11.5px] leading-[16px] text-[#534b60]">
                            {n.detail}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile chip */}
          <button
            type="button"
            onClick={() => setActiveNav("settings")}
            className="relative flex items-center gap-2 overflow-hidden rounded-[100px] px-3 py-1.5 text-white"
            title="Account & workspace settings"
          >
            <motion.div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(110deg, #5c32a6, #7c3aed, #a855f7, #06b6d4, #5c32a6)",
                backgroundSize: "200% 200%",
              }}
              animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
              transition={{ duration: 4.5, ease: "easeInOut", repeat: Infinity }}
            />
            <span className="relative z-10 flex size-6 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
              IK
            </span>
            <span className="relative z-10 hidden text-[13px] font-bold sm:inline">
              Indrajeet
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
