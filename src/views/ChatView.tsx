import { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Square,
  Paperclip,
  Copy,
  Check,
  RotateCcw,
  Pencil,
  Scale,
  Bookmark,
  Share2,
  Sparkles,
  Plus,
  AlertCircle,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import TokiOrb from "../components/TokiOrb";
import type { AccessSource, CreditLifecycleStep } from "../types/workspace";
import {
  credentialBadgeClasses,
  credentialLabel,
  generateSimulatedAnswer,
  workspaceBadgeClasses,
} from "../utils/format";

const LIFECYCLE_STEPS: ReadonlyArray<{ key: CreditLifecycleStep; label: string }> = [
  { key: "request", label: "1. Request" },
  { key: "estimate", label: "2. Estimate" },
  { key: "reserve", label: "3. Reserve" },
  { key: "execute", label: "4. Execute" },
  { key: "settle", label: "5. Settle" },
  { key: "release", label: "6. Release" },
  { key: "display", label: "7. Display" },
];

export default function ChatView() {
  const {
    activeWorkspace,
    permittedModels,
    selectedModelRef,
    setSelectedModelRef,
    selectedAccessSource,
    setSelectedAccessSource,
    connections,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createNewConversation,
    appendMessagePair,
    saveMessageToProject,
    toggleShareMessage,
    projects,
    recordCreditLifecycle,
    fallbackPolicy,
    setConsentRequest,
    pushNotification,
    addAuditLog,
    setActiveNav,
    setCouncilSeedPrompt,
  } = useWorkspace();

  const [prompt, setPrompt] = useState("");
  const [composerMode, setComposerMode] = useState<"single" | "compare" | "team">("single");
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lifecycleStep, setLifecycleStep] = useState<CreditLifecycleStep>("idle");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simulateQuotaHit, setSimulateQuotaHit] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? conversations[0] ?? null,
    [conversations, activeConversationId],
  );

  const selectedModel = useMemo(
    () => permittedModels.find((m) => m.modelRef === selectedModelRef) ?? permittedModels[0],
    [permittedModels, selectedModelRef],
  );

  // Determine available access sources inside the current workspace (enforce strict isolation!)
  const availableSources = useMemo(() => {
    const sources: AccessSource[] = ["platform"];
    const matchingConn = connections.find(
      (c) => c.provider === selectedModel?.provider && c.status !== "disabled",
    );
    if (activeWorkspace.type === "personal" && matchingConn) {
      sources.push("personal_byok");
    }
    if (activeWorkspace.type !== "personal" && matchingConn) {
      sources.push("team_byok");
    }
    return sources;
  }, [activeWorkspace.type, connections, selectedModel]);

  useEffect(() => {
    if (!availableSources.includes(selectedAccessSource)) {
      setSelectedAccessSource(availableSources[0]);
    }
  }, [availableSources, selectedAccessSource, setSelectedAccessSource]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  function stopStreaming() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsStreaming(false);
    setLifecycleStep("release");
    window.setTimeout(() => setLifecycleStep("display"), 350);
  }

  function executeRun(
    userPrompt: string,
    modelRefToUse: string,
    sourceToUse: AccessSource,
    wasFallback = false,
  ) {
    const modelSpec = permittedModels.find((m) => m.modelRef === modelRefToUse) ?? selectedModel;
    if (!modelSpec) return;

    const convId = activeConv ? activeConv.id : createNewConversation(userPrompt);
    const estCredits = sourceToUse === "platform" ? modelSpec.creditCostPer1k * 2 : 0;

    if (
      sourceToUse === "platform" &&
      activeWorkspace.platformCreditsRemaining < estCredits
    ) {
      // Platform credits exhausted -> check if healthy BYOK key exists in this workspace
      const healthyByok = connections.find((c) => c.status === "valid");
      if (healthyByok) {
        const byokSource: AccessSource =
          activeWorkspace.type === "personal" ? "personal_byok" : "team_byok";
        const fallbackModel =
          permittedModels.find((m) => m.provider === healthyByok.provider)?.modelRef ??
          modelSpec.modelRef;

        setConsentRequest({
          failedModelRef: modelSpec.modelRef,
          failedSource: "platform",
          failureReason: "Six-hour platform credit allowance exhausted.",
          suggestedModelRef: fallbackModel,
          suggestedSource: byokSource,
          suggestedLabel: healthyByok.label,
          estimatedCostInr: 0.28,
          onApprove: () => {
            addAuditLog(
              "fallback.approved",
              fallbackModel,
              "from=platform; to=" + byokSource,
            );
            executeRun(userPrompt, fallbackModel, byokSource, true);
          },
          onDecline: () => {
            setErrorBanner(
              "Run stopped: platform credits exhausted and payer switch was declined.",
            );
          },
        });
        return;
      }

      setErrorBanner(
        `Platform credits exhausted (${activeWorkspace.platformCreditsRemaining} left) and no healthy BYOK key is connected in ${activeWorkspace.name}.`,
      );
      return;
    }

    setErrorBanner(null);
    setLifecycleStep("request");

    window.setTimeout(() => setLifecycleStep("estimate"), 150);
    window.setTimeout(() => setLifecycleStep("reserve"), 300);
    window.setTimeout(() => {
      setLifecycleStep("execute");
      setIsStreaming(true);

      const fullAnswer =
        (wasFallback ? "[Fallback route approved by user]\n\n" : "") +
        generateSimulatedAnswer(
          userPrompt,
          modelSpec.name,
          sourceToUse,
          activeWorkspace.name,
        );

      let cursor = 0;
      timerRef.current = window.setInterval(() => {
        cursor += 12;
        setStreamingText(fullAnswer.slice(0, cursor));
        if (cursor >= fullAnswer.length) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          timerRef.current = null;
          setIsStreaming(false);
          setStreamingText("");
          setLifecycleStep("settle");

          const tokensIn = Math.max(40, Math.round(userPrompt.length * 1.4));
          const tokensOut = Math.round(fullAnswer.length / 4);
          const actualCredits =
            sourceToUse === "platform" ? Math.max(1, modelSpec.creditCostPer1k) : 0;
          const costInr =
            sourceToUse === "platform"
              ? 0
              : Number((((tokensIn + tokensOut) / 1000) * modelSpec.byokRateInrPer1k).toFixed(2));

          appendMessagePair({
            conversationId: convId,
            userText: attachmentName ? `${userPrompt}\n[Attached: ${attachmentName}]` : userPrompt,
            assistantText: fullAnswer,
            modelRef: modelSpec.modelRef,
            accessSource: sourceToUse,
            tokensIn,
            tokensOut,
            creditsUsed: actualCredits,
            estimatedCostInr: costInr,
            latencyMs: 840 + Math.floor(Math.random() * 450),
          });

          recordCreditLifecycle({
            modelRef: modelSpec.modelRef,
            accessSource: sourceToUse,
            reservedCredits: estCredits,
            actualCredits,
            tokens: tokensIn + tokensOut,
            estimatedCostInr: costInr,
            latencyMs: 920,
            status: wasFallback ? "fallback_routed" : "succeeded",
            reference: "Chat completion",
          });

          setAttachmentName(null);
          window.setTimeout(() => setLifecycleStep("release"), 250);
          window.setTimeout(() => setLifecycleStep("display"), 550);
        }
      }, 22);
    }, 450);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isStreaming) return;

    if (composerMode === "compare") {
      setCouncilSeedPrompt(trimmed);
      setActiveNav("council");
      return;
    }
    if (composerMode === "team") {
      setActiveNav("tasks");
      return;
    }

    // Check simulated quota exhaustion or real exhausted connection (Journey B)
    const activeConn = connections.find((c) => c.provider === selectedModel?.provider);
    const isByokExhausted =
      selectedAccessSource !== "platform" && activeConn?.status === "quota_exhausted";

    if (simulateQuotaHit || isByokExhausted) {
      setSimulateQuotaHit(false);
      const altModel =
        permittedModels.find((m) => m.modelRef !== selectedModel?.modelRef) ??
        permittedModels[0];

      pushNotification(
        "Provider quota/rate-limit hit",
        `${selectedModel?.modelRef} returned 429 quota exceeded. Fallback requires policy check.`,
        "warning",
      );

      // Section 6: Never silently change payer!
      if (fallbackPolicy.requireConfirmationOnPayerChange || selectedAccessSource === "platform") {
        const altSource: AccessSource =
          activeWorkspace.type === "personal" && connections.some((c) => c.status === "valid")
            ? "personal_byok"
            : activeWorkspace.type !== "personal" && connections.some((c) => c.status === "valid")
              ? "team_byok"
              : "platform";

        setConsentRequest({
          failedModelRef: selectedModel?.modelRef ?? selectedModelRef,
          failedSource: selectedAccessSource,
          failureReason: "Provider returned 429 Quota / Rate Limit Exceeded.",
          suggestedModelRef: altModel.modelRef,
          suggestedSource: altSource,
          suggestedLabel:
            altSource === "platform" ? "Platform 6h Credits" : "Connected Healthy Key",
          estimatedCostInr: altSource === "platform" ? 0 : 0.24,
          onApprove: () => {
            setPrompt("");
            addAuditLog(
              "fallback.approved",
              altModel.modelRef,
              `from=${selectedModel?.modelRef}; to=${altSource}`,
            );
            executeRun(trimmed, altModel.modelRef, altSource, true);
          },
          onDecline: () => {
            setErrorBanner(
              "Execution halted cleanly. Partial state preserved; no fallback call was billed.",
            );
          },
        });
        return;
      }
    }

    setPrompt("");
    executeRun(trimmed, selectedModel?.modelRef ?? selectedModelRef, selectedAccessSource);
  }

  const lastAssistantMsg = useMemo(() => {
    if (!activeConv) return null;
    return [...activeConv.messages].reverse().find((m) => m.role === "assistant") ?? null;
  }, [activeConv]);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Main Chat Canvas */}
      <div className="xl:col-span-8 flex min-h-[640px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#e2dbee] bg-white shadow-[0_14px_30px_-14px_rgba(32,24,45,0.14)]">
        {/* Chat Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dbee] bg-[#f9f8fc] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[1px] ${workspaceBadgeClasses(
                  activeWorkspace.type,
                )}`}
              >
                {activeWorkspace.badgeLabel}
              </span>
              <h1 className="truncate text-[15px] font-bold text-[#20182d]">
                {activeConv ? activeConv.title : "New workspace chat"}
              </h1>
            </div>
            <p className="mt-0.5 text-[12px] text-[#534b60]">
              {selectedModel?.providerName} · {selectedModel?.name} ·{" "}
              <span className="font-semibold text-[#5c32a6]">
                {credentialLabel(selectedAccessSource)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Thread switcher */}
            {conversations.length > 0 && (
              <select
                aria-label="Select conversation"
                value={activeConv?.id ?? ""}
                onChange={(e) => setActiveConversationId(e.target.value)}
                className="max-w-[180px] rounded-full border border-[#e2dbee] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#20182d] focus:outline-none"
              >
                {conversations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => createNewConversation()}
              className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-[#eee7fb] px-3 py-1.5 text-[12px] font-bold text-[#5c32a6] hover:bg-[#e2dbee]"
            >
              <Plus className="size-3.5" />
              New
            </button>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {errorBanner && (
            <div className="flex items-center gap-2.5 rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}

          {(!activeConv || activeConv.messages.length === 0) && !isStreaming && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <TokiOrb size="lg" />
              <h2 className="mt-4 text-[20px] font-bold tracking-[-0.5px] text-[#20182d]">
                Ready inside {activeWorkspace.name}
              </h2>
              <p className="mt-1.5 max-w-[440px] text-[14px] text-[#534b60]">
                Choose a model and credential source below. Every response clearly displays whether
                it used <span className="font-semibold">Platform access</span>,{" "}
                <span className="font-semibold">Your API key</span>, or a{" "}
                <span className="font-semibold">Team-managed key</span>.
              </p>
            </div>
          )}

          {activeConv?.messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-[20px] px-4 py-3.5 text-[14px] leading-[22px] ${
                  m.role === "user"
                    ? "bg-[#5c32a6] text-white"
                    : "border border-[#e2dbee] bg-[#f9f8fc] text-[#20182d]"
                }`}
              >
                {m.role === "assistant" && (
                  <div className="mb-2 flex flex-wrap items-center gap-2 border-b border-[#e2dbee] pb-2">
                    <span className="text-[12px] font-bold text-[#20182d]">
                      {m.providerName} · {m.modelName}
                    </span>
                    {m.accessSource && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${credentialBadgeClasses(
                          m.accessSource,
                        )}`}
                      >
                        {m.credentialLabel ?? credentialLabel(m.accessSource)}
                      </span>
                    )}
                    <span className="ml-auto text-[11px] text-[#534b60]">{m.timestamp}</span>
                  </div>
                )}

                <p className="whitespace-pre-wrap">{m.content}</p>

                {m.role === "assistant" && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#e2dbee] pt-2.5 text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(m.content);
                        setCopiedId(m.id);
                        window.setTimeout(() => setCopiedId(null), 1400);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-white px-2.5 py-1 font-semibold text-[#534b60] hover:text-[#20182d]"
                    >
                      {copiedId === m.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {copiedId === m.id ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={() => executeRun("Retry last response cleanly", selectedModelRef, selectedAccessSource)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-white px-2.5 py-1 font-semibold text-[#534b60] hover:text-[#20182d]"
                    >
                      <RotateCcw className="size-3" />
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCouncilSeedPrompt(
                          activeConv.messages.find((x) => x.role === "user")?.content ?? m.content,
                        );
                        setActiveNav("council");
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-white px-2.5 py-1 font-semibold text-[#5c32a6] hover:bg-[#eee7fb]"
                    >
                      <Scale className="size-3" />
                      Compare in Council
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        saveMessageToProject(
                          activeConv.id,
                          m.id,
                          projects[0]?.name ?? "Workspace Notes",
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#e2dbee] bg-white px-2.5 py-1 font-semibold text-[#534b60] hover:text-[#20182d]"
                    >
                      <Bookmark className="size-3" />
                      {m.savedToProject ? `Saved: ${m.savedToProject}` : "Save to project"}
                    </button>
                    {activeWorkspace.type === "team" && (
                      <button
                        type="button"
                        onClick={() => toggleShareMessage(activeConv.id, m.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${
                          m.sharedWithTeam
                            ? "border-sky-300 bg-sky-50 text-sky-700"
                            : "border-[#e2dbee] bg-white text-[#534b60]"
                        }`}
                      >
                        <Share2 className="size-3" />
                        {m.sharedWithTeam ? "Shared with team" : "Share with team"}
                      </button>
                    )}
                  </div>
                )}
                {m.role === "user" && (
                  <div className="mt-1.5 flex items-center justify-end gap-2 text-[10.5px] text-white/75">
                    <button
                      type="button"
                      onClick={() => setPrompt(m.content)}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <Pencil className="size-2.5" />
                      Edit
                    </button>
                    <span>{m.timestamp}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Live Streaming Assistant Bubble */}
          {isStreaming && (
            <div className="flex flex-col items-start">
              <div className="max-w-[88%] rounded-[20px] border border-[#d8cceb] bg-[#eee7fb]/60 px-4 py-3.5 text-[14px] leading-[22px] text-[#20182d]">
                <div className="mb-2 flex items-center gap-2">
                  <TokiOrb size="sm" active />
                  <span className="text-[12px] font-bold text-[#5c32a6]">
                    {selectedModel?.name} streaming via {credentialLabel(selectedAccessSource)}...
                  </span>
                </div>
                <p className="whitespace-pre-wrap">
                  {streamingText}
                  <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[#5c32a6] align-middle" />
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} className="border-t border-[#e2dbee] bg-[#f9f8fc] p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* Mode switch */}
            <div className="inline-flex rounded-full border border-[#e2dbee] bg-white p-0.5 text-[12px]">
              {(
                [
                  { id: "single", label: "Single model" },
                  { id: "compare", label: "Compare (Council)" },
                  { id: "team", label: "AI Team" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setComposerMode(m.id)}
                  className={`rounded-full px-3 py-1 font-bold transition-colors ${
                    composerMode === m.id
                      ? "bg-[#eee7fb] text-[#5c32a6]"
                      : "text-[#534b60] hover:text-[#20182d]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Demo toggle to test Journey B quota fallback */}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e2dbee] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#534b60]">
              <input
                type="checkbox"
                checked={simulateQuotaHit}
                onChange={(e) => setSimulateQuotaHit(e.target.checked)}
                className="accent-[#5c32a6]"
              />
              Simulate 429 quota limit (test fallback consent)
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Model selector"
              value={selectedModelRef}
              onChange={(e) => setSelectedModelRef(e.target.value)}
              className="rounded-full border border-[#e2dbee] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#20182d] focus:outline-none"
            >
              {permittedModels.map((m) => (
                <option key={m.modelRef} value={m.modelRef}>
                  {m.providerName}: {m.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Credential access source"
              value={selectedAccessSource}
              onChange={(e) => setSelectedAccessSource(e.target.value as AccessSource)}
              className="rounded-full border border-[#e2dbee] bg-white px-3 py-2 text-[12.5px] font-bold text-[#5c32a6] focus:outline-none"
            >
              {availableSources.map((s) => (
                <option key={s} value={s}>
                  {credentialLabel(s)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setAttachmentName((prev) => (prev ? null : "architecture-notes.pdf"))
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[12px] font-semibold ${
                attachmentName
                  ? "border-[#5c32a6] bg-[#eee7fb] text-[#5c32a6]"
                  : "border-[#e2dbee] bg-white text-[#534b60] hover:text-[#20182d]"
              }`}
            >
              <Paperclip className="size-3.5" />
              {attachmentName ?? "Attach"}
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Ask ${selectedModel?.name ?? "AI"} inside ${activeWorkspace.name}...`}
              className="min-w-0 flex-1 rounded-full border border-[#e2dbee] bg-white px-4 py-3 text-[14px] text-[#20182d] placeholder:text-[#534b60]/60 focus:border-[#8b5cf6] focus:outline-none"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-3 text-[13px] font-bold text-white hover:bg-rose-700"
              >
                <Square className="size-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!prompt.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#5c32a6] px-5 py-3 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                <Send className="size-3.5" />
                Send
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Right Inspector */}
      <aside className="xl:col-span-4 flex flex-col gap-4">
        <div className="rounded-[24px] border border-[#e2dbee] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-bold uppercase tracking-[1.5px] text-[#5c32a6]">
              Right Inspector
            </p>
            <Sparkles className="size-4 text-[#5c32a6]" />
          </div>
          <h2 className="mt-1 text-[18px] font-bold text-[#20182d]">
            Model, Credential & Cost Trace
          </h2>

          <div className="mt-4 space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between rounded-[14px] bg-[#f9f8fc] px-3.5 py-2.5">
              <span className="text-[#534b60]">Provider & Model</span>
              <span className="font-bold text-[#20182d]">
                {selectedModel?.providerName} · {selectedModel?.name}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] bg-[#f9f8fc] px-3.5 py-2.5">
              <span className="text-[#534b60]">Credential Source</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${credentialBadgeClasses(
                  selectedAccessSource,
                )}`}
              >
                {credentialLabel(selectedAccessSource)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] bg-[#f9f8fc] px-3.5 py-2.5">
              <span className="text-[#534b60]">Last Run Tokens</span>
              <span className="font-bold text-[#20182d]">
                {lastAssistantMsg
                  ? `${(lastAssistantMsg.tokensIn ?? 0) + (lastAssistantMsg.tokensOut ?? 0)} tok`
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] bg-[#f9f8fc] px-3.5 py-2.5">
              <span className="text-[#534b60]">Cost / Credits</span>
              <span className="font-bold text-[#20182d]">
                {lastAssistantMsg
                  ? lastAssistantMsg.accessSource === "platform"
                    ? `${lastAssistantMsg.creditsUsed ?? 0} platform cr`
                    : `₹${(lastAssistantMsg.estimatedCostInr ?? 0).toFixed(2)} est. BYOK`
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] bg-[#f9f8fc] px-3.5 py-2.5">
              <span className="text-[#534b60]">Latency / Req ID</span>
              <span className="font-mono text-[12px] font-semibold text-[#20182d]">
                {lastAssistantMsg
                  ? `${lastAssistantMsg.latencyMs}ms · ${lastAssistantMsg.requestId}`
                  : "—"}
              </span>
            </div>
          </div>

          {/* 7-step credit lifecycle from Section 5 */}
          <div className="mt-5 border-t border-[#e2dbee] pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
              Credit Lifecycle (Section 5)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {LIFECYCLE_STEPS.map((step) => {
                const isActive = lifecycleStep === step.key;
                return (
                  <span
                    key={step.key}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      isActive
                        ? "border-[#5c32a6] bg-[#5c32a6] text-white"
                        : "border-[#e2dbee] bg-[#f9f8fc] text-[#534b60]"
                    }`}
                  >
                    {step.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Provider Retention Notice */}
        <div className="rounded-[22px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-4 text-[12.5px] leading-[18px] text-[#534b60]">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#5c32a6]">
            Provider Data Notice
          </p>
          <p className="mt-1.5">{selectedModel?.retentionNote}</p>
        </div>
      </aside>
    </div>
  );
}
