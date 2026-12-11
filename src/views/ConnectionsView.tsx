import { useState } from "react";
import { KeyRound, Plus, Shield, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { ConnectionHealth, ProviderId } from "../types/workspace";
import { healthBadge, workspaceBadgeClasses } from "../utils/format";

export default function ConnectionsView() {
  const {
    activeWorkspace,
    models,
    connections,
    addConnection,
    toggleConnectionHealth,
    removeConnection,
  } = useWorkspace();

  const [showAdd, setShowAdd] = useState(false);
  const [provider, setProvider] = useState<ProviderId>("openai");
  const [label, setLabel] = useState("");
  const [rawKey, setRawKey] = useState("");
  const [spendCap, setSpendCap] = useState("1500");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = addConnection({
      provider,
      label,
      rawKey,
      ownerScope: activeWorkspace.type,
      monthlySpendCapInr: spendCap ? Number(spendCap) : undefined,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setLabel("");
      setRawKey("");
      setShowAdd(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
              06 / MODELS & API CONNECTIONS
            </p>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${workspaceBadgeClasses(
                activeWorkspace.type,
              )}`}
            >
              {activeWorkspace.badgeLabel} Scope
            </span>
          </div>
          <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
            {activeWorkspace.type === "personal"
              ? "Personal API Connections & Vault"
              : "Team-Managed & Client API Vault"}
          </h1>
          <p className="mt-1 max-w-[700px] text-[14px] text-[#534b60]">
            Keys are validated via a minimal safe request and encrypted server-side. Only masked
            suffixes and status are shown. Personal keys never automatically leak into team or
            client workspaces.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-2 rounded-[100px] bg-[#5c32a6] px-5 py-2.5 text-[13px] font-bold text-white hover:opacity-90"
        >
          <Plus className="size-4" />
          Connect {activeWorkspace.type === "personal" ? "Personal Key" : "Org/Client Key"}
        </button>
      </section>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-[16px] border px-4 py-3 text-[13px] font-medium ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertTriangle className="size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Connect Key Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-[22px] border border-[#d8cceb] bg-[#eee7fb]/75 p-5"
        >
          <h2 className="text-[17px] font-bold text-[#20182d]">
            Connect & Validate Provider Key ({activeWorkspace.name})
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#534b60]">
            Never enter consumer chat passwords. Paste only a provider API key (tip: include
            “exhaust” in the test string to simulate an exhausted free-tier key).
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderId)}
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13px] font-bold text-[#20182d]"
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="google">Google Gemini</option>
              <option value="mistral">Mistral</option>
              <option value="groq">Groq</option>
            </select>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Connection label"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13.5px] text-[#20182d]"
            />
            <input
              type="password"
              required
              value={rawKey}
              onChange={(e) => setRawKey(e.target.value)}
              placeholder="Paste API key (e.g. sk-...1234)"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13.5px] text-[#20182d]"
            />
            <input
              type="number"
              min={0}
              value={spendCap}
              onChange={(e) => setSpendCap(e.target.value)}
              placeholder="Monthly spend cap (₹)"
              className="rounded-full border border-[#e2dbee] bg-white px-4 py-2.5 text-[13.5px] text-[#20182d]"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-full border border-[#d8cceb] bg-white px-4 py-2 text-[12.5px] font-bold text-[#534b60]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#5c32a6] px-5 py-2 text-[12.5px] font-bold text-white"
            >
              Validate & Store Reference
            </button>
          </div>
        </form>
      )}

      {/* Stored Connections List */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {connections.map((conn) => {
          const badge = healthBadge(conn.status);
          return (
            <div
              key={conn.id}
              className="flex flex-col justify-between rounded-[22px] border border-[#e2dbee] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-2xl bg-[#eee7fb] text-[#5c32a6]">
                      <KeyRound className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#20182d]">{conn.label}</h3>
                      <p className="font-mono text-[12px] text-[#534b60]">
                        {conn.providerName} · {conn.maskedSuffix}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-[14px] bg-[#f9f8fc] p-3 text-[12px]">
                  <div>
                    <span className="text-[#534b60]">Last validated</span>
                    <p className="font-bold text-[#20182d]">{conn.lastValidatedAt}</p>
                  </div>
                  <div>
                    <span className="text-[#534b60]">Spend / Cap</span>
                    <p className="font-bold text-[#20182d]">
                      ₹{conn.currentMonthSpendInr.toFixed(2)} / ₹
                      {conn.monthlySpendCapInr ?? "No cap"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2dbee] pt-3">
                <select
                  aria-label={`Change simulated health for ${conn.label}`}
                  value={conn.status}
                  onChange={(e) =>
                    toggleConnectionHealth(conn.id, e.target.value as ConnectionHealth)
                  }
                  className="rounded-full border border-[#e2dbee] bg-[#f9f8fc] px-3 py-1 text-[11.5px] font-bold text-[#20182d]"
                >
                  <option value="valid">Simulate: Healthy</option>
                  <option value="rate_limited">Simulate: Rate Limited</option>
                  <option value="quota_exhausted">Simulate: Quota Exhausted</option>
                  <option value="disabled">Simulate: Disabled</option>
                </select>

                <button
                  type="button"
                  onClick={() => removeConnection(conn.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11.5px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="size-3" />
                  Disconnect
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Provider / Model Terms & Data Retention Register (Section 13) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
        <div className="flex items-center gap-2 text-[#5c32a6]">
          <Shield className="size-5" />
          <h2 className="text-[18px] font-bold text-[#20182d]">
            Provider Model Catalog & Data Retention Register
          </h2>
        </div>
        <p className="mt-1 text-[13px] text-[#534b60]">
          Section 13 compliance notice: we explain data flows accurately and never claim provider
          API data is never retained unless current provider terms support it.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#d8cceb] text-[11px] font-bold uppercase tracking-[1.2px] text-[#5c32a6]">
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Context</th>
                <th className="py-2 pr-4">Platform Rate</th>
                <th className="py-2 pr-4">Est. BYOK Rate</th>
                <th className="py-2">Data Retention Disclosure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d8cceb]/60">
              {models.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 pr-4 font-bold text-[#20182d]">
                    {m.providerName} · {m.name}
                  </td>
                  <td className="py-2.5 pr-4 text-[#534b60]">{m.contextWindow}</td>
                  <td className="py-2.5 pr-4 font-semibold text-[#5c32a6]">
                    {m.platformEligible ? `${m.creditCostPer1k} cr / 1k` : "BYOK only"}
                  </td>
                  <td className="py-2.5 pr-4 font-semibold text-[#20182d]">
                    ₹{m.byokRateInrPer1k.toFixed(2)} / 1k
                  </td>
                  <td className="py-2.5 text-[#534b60]">{m.retentionNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
