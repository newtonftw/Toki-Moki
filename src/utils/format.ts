import type { AccessSource, ConnectionHealth, WorkspaceType } from "../types/workspace";

export function credentialLabel(source: AccessSource): string {
  switch (source) {
    case "platform":
      return "Platform access";
    case "personal_byok":
      return "Your API key";
    case "team_byok":
      return "Team-managed key";
  }
}

export function credentialBadgeClasses(source: AccessSource): string {
  switch (source) {
    case "platform":
      return "bg-[#eee7fb] text-[#5c32a6] border-[#d8cceb]";
    case "personal_byok":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "team_byok":
      return "bg-sky-50 text-sky-700 border-sky-200";
  }
}

export function workspaceBadgeClasses(type: WorkspaceType): string {
  switch (type) {
    case "personal":
      return "bg-[#eee7fb] text-[#5c32a6] border-[#d8cceb]";
    case "team":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "client":
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

export function healthBadge(health: ConnectionHealth): { label: string; cls: string } {
  switch (health) {
    case "valid":
      return { label: "Healthy", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "rate_limited":
      return { label: "Rate limited", cls: "bg-amber-50 text-amber-800 border-amber-200" };
    case "quota_exhausted":
      return { label: "Quota exhausted", cls: "bg-rose-50 text-rose-700 border-rose-200" };
    case "disabled":
      return { label: "Disabled", cls: "bg-zinc-100 text-zinc-600 border-zinc-200" };
  }
}

export function formatLocalTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "06:00";
  }
}

export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function generateSimulatedAnswer(
  prompt: string,
  modelName: string,
  source: AccessSource,
  workspaceName: string,
  roleHint?: string,
): string {
  const cleanPrompt = prompt.trim();
  const payerNote =
    source === "platform"
      ? "platform-funded 6-hour credit allowance"
      : source === "personal_byok"
        ? "your personal BYOK connection (no platform credits deducted)"
        : "team-managed organisation key (secret stays server-side)";

  if (roleHint) {
    return `[${roleHint} · ${modelName}]\nRegarding "${cleanPrompt.slice(0, 90)}${cleanPrompt.length > 90 ? "..." : ""}":\n\n• Scope verified inside ${workspaceName} using ${payerNote}.\n• Key recommendation: keep provider adapter contracts uniform, separate platform credit limits from upstream provider RPM/TPM limits, and require explicit consent before switching payers.\n• Caveat: Validate latency and token caps against your workspace policy before promoting to production.`;
  }

  return `Here is a structured response from ${modelName} inside ${workspaceName} (routed via ${payerNote}):\n\n1. Direct takeaway: For "${cleanPrompt.slice(0, 80)}${cleanPrompt.length > 80 ? "..." : ""}", isolate workspace state so credentials, conversations, and usage attribution never cross workspace boundaries.\n2. Execution guardrails: Reserve estimated credits atomically before streaming, then settle against actual tokens and release any unused reservation.\n3. Next step: You can compare this answer side-by-side in AI Council, ask another model, or save it directly to a project.`;
}
