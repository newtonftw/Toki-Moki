import { Shield, Code2, Sparkles } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";

const PRICING_TIERS = [
  {
    plan: "Free",
    price: "₹0",
    features: "Personal workspace, basic chat, limited comparison, usage view",
    inference: "Small six-hour credit allowance; fair-use limits",
    byok: "Connect supported personal key if enabled",
  },
  {
    plan: "Pro",
    price: "₹499 / mo",
    features: "More projects, history, advanced comparisons, saved workflows",
    inference: "No unlimited inference; any included credits stated clearly",
    byok: "Personal BYOK and cost tracking",
  },
  {
    plan: "Team",
    price: "₹1,499 / mo",
    features: "Up to 5 members, shared projects, AI Teams, admin controls",
    inference: "Optional pooled allowance with admin-set limits",
    byok: "Team-managed keys and member permissions",
  },
  {
    plan: "Business",
    price: "Custom",
    features: "Advanced controls, audit, support, custom policies",
    inference: "Contracted allowance or customer-funded inference",
    byok: "Centralised organisation controls",
  },
] as const;

export default function SettingsView() {
  const { activeWorkspace, fallbackPolicy, updateFallbackPolicy } = useWorkspace();

  return (
    <div className="flex flex-col gap-6">
      {/* Fallback Policy Controls (Section 6) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <div className="flex items-center gap-2 text-[#5c32a6]">
          <Shield className="size-5" />
          <p className="text-[12px] font-bold uppercase tracking-[1.6px]">
            09 / FALLBACK POLICY & SETTINGS
          </p>
        </div>
        <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
          Fallback & Billing Protection ({activeWorkspace.name})
        </h1>
        <p className="mt-1 max-w-[720px] text-[14px] text-[#534b60]">
          Automatic fallback is <strong>OFF by default</strong> for any route that could change
          payer or incur a different charge.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex items-start gap-3 rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4">
            <input
              type="checkbox"
              checked={fallbackPolicy.autoFallbackSamePayer}
              onChange={(e) =>
                updateFallbackPolicy({ autoFallbackSamePayer: e.target.checked })
              }
              className="mt-1 accent-[#5c32a6]"
            />
            <div>
              <p className="text-[14px] font-bold text-[#20182d]">
                Allow fallback within same platform-funded allowance
              </p>
              <p className="text-[12.5px] text-[#534b60]">
                May route to another eligible platform model without changing payer.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4">
            <input
              type="checkbox"
              checked={fallbackPolicy.requireConfirmationOnPayerChange}
              onChange={(e) =>
                updateFallbackPolicy({ requireConfirmationOnPayerChange: e.target.checked })
              }
              className="mt-1 accent-[#5c32a6]"
            />
            <div>
              <p className="text-[14px] font-bold text-[#20182d]">
                Require explicit confirmation when changing payer / credential owner
              </p>
              <p className="text-[12.5px] text-[#534b60]">
                Always show cost warning before switching from platform credits to BYOK or Team key.
              </p>
            </div>
          </label>

          <label className="block rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4">
            <span className="text-[12.5px] font-bold text-[#534b60]">
              Max extra spend per task (₹)
            </span>
            <input
              type="number"
              value={fallbackPolicy.maxExtraSpendPerTaskInr}
              onChange={(e) =>
                updateFallbackPolicy({ maxExtraSpendPerTaskInr: Number(e.target.value) })
              }
              className="mt-1.5 w-full rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[14px] font-bold text-[#20182d]"
            />
          </label>

          <label className="block rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4">
            <span className="text-[12.5px] font-bold text-[#534b60]">Max fallback attempts</span>
            <input
              type="number"
              min={0}
              max={3}
              value={fallbackPolicy.maxAttempts}
              onChange={(e) => updateFallbackPolicy({ maxAttempts: Number(e.target.value) })}
              className="mt-1.5 w-full rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[14px] font-bold text-[#20182d]"
            />
          </label>
        </div>
      </section>

      {/* Subscription Tiers & Transparent Wording (Section 4) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-[#eee7fb]/70 p-6">
        <div className="flex items-center gap-2 text-[#5c32a6]">
          <Sparkles className="size-5" />
          <h2 className="text-[20px] font-bold text-[#20182d]">
            India-First Workspace Plans (Starting Hypothesis)
          </h2>
        </div>
        <p className="mt-2 rounded-[16px] border border-[#d8cceb] bg-white/90 p-3.5 text-[13.5px] leading-[21px] text-[#20182d]">
          “Your subscription unlocks the workspace. AI usage is billed separately depending on the
          access method. Platform credits are limited and refresh every six hours. When you connect
          your own API key, your AI provider bills you directly.”
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PRICING_TIERS.map((tier) => {
            const isCurrent = activeWorkspace.planName === tier.plan;
            return (
              <div
                key={tier.plan}
                className={`flex flex-col justify-between rounded-[20px] border p-5 ${
                  isCurrent
                    ? "border-[#5c32a6] bg-white shadow-[0_14px_28px_-14px_rgba(92,50,166,0.3)]"
                    : "border-[#e2dbee] bg-white/85"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[18px] font-bold text-[#20182d]">{tier.plan}</h3>
                    {isCurrent && (
                      <span className="rounded-full bg-[#eee7fb] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#5c32a6]">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-display text-[26px] font-extrabold text-[#5c32a6]">
                    {tier.price}
                  </p>
                  <div className="mt-3 space-y-2 text-[12.5px] text-[#534b60]">
                    <p>
                      <strong className="text-[#20182d]">Workspace:</strong> {tier.features}
                    </p>
                    <p>
                      <strong className="text-[#20182d]">Platform:</strong> {tier.inference}
                    </p>
                    <p>
                      <strong className="text-[#20182d]">BYOK:</strong> {tier.byok}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Canonical Request & Adapter Blueprint Reference (Section 7) */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-[#080810] p-6 text-white">
        <div className="flex items-center gap-2 text-[#c084fc]">
          <Code2 className="size-5" />
          <h2 className="text-[17px] font-bold">
            Frontend-to-Router Canonical Request Contract (Blueprint Section 7)
          </h2>
        </div>
        <p className="mt-1 text-[12.5px] text-white/70">
          The browser sends only a credential reference (`credential_ref`) — never raw API keys.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-[16px] border border-white/15 bg-white/[0.05] p-4 font-mono text-[12px] leading-[19px] text-[#e4d4ff]">
{`{
  "workspace_id": "${activeWorkspace.id}",
  "conversation_id": "conv_active",
  "task_id": null,
  "model_ref": "anthropic:claude-sonnet-4",
  "access_source": "${activeWorkspace.type === "personal" ? "platform | personal_byok" : "platform | team_byok"}",
  "credential_ref": "kms_ref_masked",
  "messages": [],
  "max_output_tokens": 2000,
  "stream": true,
  "fallback_policy_id": "pol_${activeWorkspace.id}"
}`}
        </pre>
      </section>
    </div>
  );
}
