import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { credentialLabel } from "../utils/format";

/**
 * Section 6 & Journey B: Explicit Payer / Credential Change Consent Modal.
 * Never silently switch from platform credits to BYOK or another payer.
 */
export default function FallbackConsentModal() {
  const { consentRequest, setConsentRequest } = useWorkspace();

  return (
    <AnimatePresence>
      {consentRequest && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => {
            consentRequest.onDecline();
            setConsentRequest(null);
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-[24px] border border-white/20 bg-[#080810]/92 p-6 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.2)] backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/20 text-amber-300">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-amber-300">
                  Explicit Fallback Consent Required
                </p>
                <h3 className="mt-0.5 text-[18px] font-bold leading-snug">
                  Provider limit reached — confirm payer change
                </h3>
              </div>
            </div>

            <div className="mt-4 rounded-[16px] border border-white/15 bg-white/[0.06] p-3.5 text-[13px] leading-[20px] text-white/85">
              <p>
                <span className="font-semibold text-white">Failed route:</span>{" "}
                {consentRequest.failedModelRef} ({credentialLabel(consentRequest.failedSource)})
              </p>
              <p className="mt-1 text-rose-300">Reason: {consentRequest.failureReason}</p>
            </div>

            <div className="mt-3 rounded-[16px] border border-[#c084fc]/35 bg-[#5c32a6]/25 p-3.5 text-[13px] leading-[20px]">
              <div className="flex items-center gap-2 font-bold text-[#e4d4ff]">
                <ShieldAlert className="size-4" />
                Proposed Bounded Fallback Route
              </div>
              <p className="mt-1.5 text-white">
                Model: <span className="font-bold">{consentRequest.suggestedModelRef}</span>
              </p>
              <p className="text-white/90">
                Billing source:{" "}
                <span className="font-bold text-emerald-300">
                  {consentRequest.suggestedLabel} ({credentialLabel(consentRequest.suggestedSource)})
                </span>
              </p>
              <p className="mt-1 text-[12px] text-white/75">
                Estimated extra cost: ~₹{consentRequest.estimatedCostInr.toFixed(2)} (billed directly by your provider or pool; never switched silently).
              </p>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  consentRequest.onDecline();
                  setConsentRequest(null);
                }}
                className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[13px] font-bold text-white/85 hover:bg-white/15"
              >
                Stop Run
              </button>
              <button
                type="button"
                onClick={() => {
                  consentRequest.onApprove();
                  setConsentRequest(null);
                }}
                className="rounded-full bg-white px-5 py-2 text-[13px] font-bold text-[#20182d] transition-opacity hover:opacity-90"
              >
                Approve Fallback & Run
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
