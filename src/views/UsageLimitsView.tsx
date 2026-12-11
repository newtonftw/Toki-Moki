import { Clock, Gauge, ShieldCheck } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { credentialBadgeClasses, credentialLabel, formatLocalTime } from "../utils/format";

export default function UsageLimitsView() {
  const {
    activeWorkspace,
    ledger,
    usageEvents,
    limitPolicy,
    updateLimitPolicy,
    models,
    resetSixHourWindow,
  } = useWorkspace();

  const totalByokInr = usageEvents
    .filter((u) => u.accessSource !== "platform")
    .reduce((s, u) => s + u.estimatedCostInr, 0);

  function toggleAllowedModel(modelRef: string) {
    const exists = limitPolicy.allowedModelRefs.includes(modelRef);
    const next = exists
      ? limitPolicy.allowedModelRefs.filter((m) => m !== modelRef)
      : [...limitPolicy.allowedModelRefs, modelRef];
    if (next.length === 0) return;
    updateLimitPolicy({ allowedModelRefs: next });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header Summary */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div
          className="rounded-[24px] p-6 text-white shadow-[0_18px_40px_-14px_rgba(36,23,56,0.4)]"
          style={{
            backgroundImage:
              "linear-gradient(145.48deg, rgb(36, 23, 56) 0%, rgb(76, 39, 133) 100%)",
          }}
        >
          <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#e4d4ff]">
            Six-Hour Platform Credit Balance
          </p>
          <p className="mt-2 font-display text-[40px] font-extrabold leading-none">
            {activeWorkspace.platformCreditsRemaining}
            <span className="text-[18px] font-medium text-[#e4d4ff]">
              {" "}
              / {activeWorkspace.platformCreditsTotal} cr
            </span>
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-[#f0e5ff]">
            <Clock className="size-3.5" />
            Next refresh at {formatLocalTime(activeWorkspace.nextRefreshIso)} (local)
          </p>
          <button
            type="button"
            onClick={resetSixHourWindow}
            className="mt-4 rounded-full bg-white px-4 py-1.5 text-[12px] font-bold text-[#241738]"
          >
            Simulate 6h Refresh
          </button>
        </div>

        <div className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
          <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#5c32a6]">
            Separate BYOK Metering
          </p>
          <p className="mt-2 font-display text-[36px] font-extrabold text-[#20182d]">
            ₹{totalByokInr.toFixed(2)}
          </p>
          <p className="mt-2 text-[12.5px] leading-[18px] text-[#534b60]">
            Estimated spend across personal/team keys. Provider invoices remain the billing source
            of truth. BYOK never deducts platform credits.
          </p>
        </div>

        <div className="rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
          <div className="flex items-center gap-2 text-[#5c32a6]">
            <Gauge className="size-4" />
            <p className="text-[11px] font-bold uppercase tracking-[1.5px]">
              Multi-Scope Guardrails
            </p>
          </div>
          <div className="mt-3 space-y-1.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#534b60]">Per-request cap</span>
              <span className="font-bold text-[#20182d]">
                {limitPolicy.maxOutputTokens} out tokens
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#534b60]">Max concurrent tasks</span>
              <span className="font-bold text-[#20182d]">{limitPolicy.maxConcurrentTasks}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#534b60]">Task call budget</span>
              <span className="font-bold text-[#20182d]">{limitPolicy.taskMaxCalls} calls</span>
            </div>
          </div>
        </div>
      </section>

      {/* Append-Only Credit Ledger (Section 5 & 9) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <h2 className="text-[18px] font-bold text-[#20182d]">
          Append-Only Credit Ledger ({activeWorkspace.name})
        </h2>
        <p className="mt-0.5 text-[13px] text-[#534b60]">
          Auditable reserve, debit, release, and adjustment rows instead of a single mutable balance.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#e2dbee] text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Model / Route</th>
                <th className="py-2 pr-4">Reference</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2dbee]/60">
              {ledger.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        row.action === "reserve"
                          ? "bg-amber-50 text-amber-800"
                          : row.action === "release"
                            ? "bg-emerald-50 text-emerald-700"
                            : row.action === "debit"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-[#eee7fb] text-[#5c32a6]"
                      }`}
                    >
                      {row.action}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-[#20182d]">
                    {row.amount > 0 ? `+${row.amount}` : row.amount} cr
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[12px] text-[#534b60]">
                    {row.modelRef}
                  </td>
                  <td className="py-2.5 pr-4 text-[#20182d]">{row.reference}</td>
                  <td className="py-2.5 text-[#534b60]">{row.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Usage Events + Admin Limit Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-[24px] border border-[#e2dbee] bg-white p-6">
          <h2 className="text-[18px] font-bold text-[#20182d]">Usage Events Log</h2>
          <div className="mt-4 space-y-2.5">
            {usageEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#e2dbee] bg-[#f9f8fc] px-4 py-3 text-[12.5px]"
              >
                <div>
                  <p className="font-bold text-[#20182d]">
                    {ev.modelRef} · {ev.tokens} tok
                  </p>
                  <p className="text-[#534b60]">
                    {ev.userName} · {ev.requestId} · {ev.latencyMs}ms
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${credentialBadgeClasses(
                      ev.accessSource,
                    )}`}
                  >
                    {credentialLabel(ev.accessSource)}
                  </span>
                  <span className="font-bold text-[#20182d]">
                    {ev.accessSource === "platform"
                      ? `${ev.creditsDeducted} cr`
                      : `₹${ev.estimatedCostInr.toFixed(2)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Admin Limit Policies & Model Allowlist */}
        <section className="lg:col-span-5 rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
          <div className="flex items-center gap-2 text-[#5c32a6]">
            <ShieldCheck className="size-5" />
            <h2 className="text-[18px] font-bold text-[#20182d]">Workspace Limits & Allowlist</h2>
          </div>

          <div className="mt-4 space-y-3 text-[13px]">
            <label className="block">
              <span className="font-semibold text-[#534b60]">Max output tokens per request</span>
              <input
                type="number"
                value={limitPolicy.maxOutputTokens}
                onChange={(e) => updateLimitPolicy({ maxOutputTokens: Number(e.target.value) })}
                className="mt-1 w-full rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 font-bold text-[#20182d]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-[#534b60]">Monthly spend budget cap (₹)</span>
              <input
                type="number"
                value={limitPolicy.teamMonthlyBudgetInr}
                onChange={(e) =>
                  updateLimitPolicy({ teamMonthlyBudgetInr: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 font-bold text-[#20182d]"
              />
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#20182d]">
              <input
                type="checkbox"
                checked={limitPolicy.hardStopOnBudget}
                onChange={(e) => updateLimitPolicy({ hardStopOnBudget: e.target.checked })}
                className="accent-[#5c32a6]"
              />
              Hard stop when monthly budget cap is reached
            </label>
          </div>

          <div className="mt-5 border-t border-[#d8cceb] pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
              Workspace Model Allowlist
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {models.map((m) => {
                const allowed = limitPolicy.allowedModelRefs.includes(m.modelRef);
                return (
                  <button
                    key={m.modelRef}
                    type="button"
                    onClick={() => toggleAllowedModel(m.modelRef)}
                    className={`rounded-full border px-3 py-1 text-[11.5px] font-bold transition-colors ${
                      allowed
                        ? "border-[#5c32a6] bg-[#5c32a6] text-white"
                        : "border-[#d8cceb] bg-white text-[#534b60]"
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
