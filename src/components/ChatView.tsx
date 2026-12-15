import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  AlertCircle,
  ChevronDown,
  LoaderCircle,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { ChatMessage, ModelMode, Project } from "../types";
import TokiOrb from "./TokiOrb";

const SUGGESTIONS = [
  { title: "Help me brainstorm", prompt: "Help me brainstorm a few fresh ideas for this project." },
  { title: "Make a project plan", prompt: "Help me turn this project into a clear, practical plan." },
  { title: "Write a first draft", prompt: "Help me write a strong first draft for this project." },
];

interface ChatViewProps {
  project: Project;
  messages: ChatMessage[];
  onSend: (text: string) => Promise<void>;
  onOpenSidebar: () => void;
  onNewChat: () => void;
  enterToSend: boolean;
  showSuggestions: boolean;
  modelMode: ModelMode;
  runningModelMode?: ModelMode;
  onModelModeChange: (mode: ModelMode) => void;
  isSending: boolean;
  errorMessage: string | null;
}

function getModelName(mode: ModelMode): string {
  switch (mode) {
    case "decider":
      return "Perplexity Decider Flash V1.3";
    case "gemini":
      return "Gemini · Google API";
    case "glm":
      return "GLM 5.3 Flash · Ollama Cloud";
    case "muse":
      return "Muse Ember 1.1 · OpenRouter";
    case "nemotron":
      return "Nemotron 3.5 Lightning · OpenRouter";
    case "further":
      return "Claude Fable 5.2 + Gemini · Further";
  }
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <article className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {isUser ? (
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e9e1f4] text-[10px] font-extrabold text-[#65409e]">
          YOU
        </div>
      ) : (
        <TokiOrb size="sm" active />
      )}
      <div className={`max-w-[min(78%,680px)] ${isUser ? "text-right" : ""}`}>
        <p className={`mb-1.5 text-[11px] font-bold ${isUser ? "text-[#877d91]" : "text-[#7955ad]"}`}>
          {isUser
            ? "You"
            : message.assistantMode === "decider"
              ? "Perplexity Decider Flash V1.3"
              : message.assistantMode === "gemini"
              ? "Gemini"
              : message.assistantMode === "glm"
                ? "GLM 5.3 Flash"
                : message.assistantMode === "muse"
                  ? "Muse Ember 1.1"
                  : message.assistantMode === "nemotron"
                    ? "Nemotron 3.5 Lightning"
              : "Further · Combined response"}
        </p>
        <div
          className={`rounded-[20px] px-4 py-3.5 text-left text-[14px] leading-[1.75] ${
            isUser
              ? "rounded-tr-md bg-[#eee7fb] text-[#35264d]"
              : "rounded-tl-md border border-[#ebe6f1] bg-white text-[#40384b] shadow-[0_5px_16px_-12px_rgba(32,24,45,0.3)]"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="chat-markdown">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ChatView({
  project,
  messages,
  onSend,
  onOpenSidebar,
  onNewChat,
  enterToSend,
  showSuggestions,
  modelMode,
  runningModelMode,
  onModelModeChange,
  isSending,
  errorMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState("");
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const modelGroups =
    modelMode === "decider"
      ? ["Perplexity Decider Flash V1.3"]
      : modelMode === "gemini"
      ? ["Gemini"]
      : modelMode === "glm"
        ? ["GLM 5.3 Flash"]
        : modelMode === "muse"
          ? ["Muse Ember 1.1"]
          : modelMode === "nemotron"
            ? ["Nemotron 3.5 Lightning"]
          : ["Claude Fable 5.2", "Gemini"];
  const selectedModelLabel = getModelName(modelMode);
  const activeMode = runningModelMode ?? modelMode;
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const area = scrollAreaRef.current;
    if (!area) return;
    if (messages.length === 0) {
      area.scrollTop = 0;
      setShowScrollButton(false);
      return;
    }
    area.scrollTo({ top: area.scrollHeight, behavior: "smooth" });
    setShowScrollButton(false);
  }, [messages]);

  function submitMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message) return;
    void onSend(message);
    setDraft("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (enterToSend && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  }

  function handleScroll() {
    const area = scrollAreaRef.current;
    if (!area) return;
    setShowScrollButton(
      area.scrollHeight - area.scrollTop - area.clientHeight > 160,
    );
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#e8e2ee] bg-[#f9f8fc]/90 px-4 backdrop-blur-md sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open projects"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#5c32a6] lg:hidden"
          >
            <Menu className="size-[17px]" />
          </button>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[11px] bg-[#eee7fb] text-[#7046ad]">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[13px] font-bold text-[#20182d]">{project.name}</h1>
            <p className="truncate text-[10px] font-semibold text-[#948a9f]">
              Selected model: {selectedModelLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-2 rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[11px] font-bold text-[#5c32a6] transition hover:bg-[#eee7fb]/65 sm:px-4 sm:text-[12px]"
        >
          <Plus className="size-3.5" />
          <span>New chat</span>
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 pb-8 pt-8 sm:px-8"
        >
          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full w-full max-w-[820px] flex-col justify-start pb-5 pt-4 sm:pt-10">
              <div className="mb-5 flex items-center gap-3">
                <TokiOrb size="md" active />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#7955ad]">
                    A little spark for
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#776d83]">{project.name}</p>
                </div>
              </div>
              <h2 className="max-w-[680px] font-display text-[34px] font-extrabold leading-[1.13] tracking-[-1.5px] text-[#20182d] sm:text-[48px]">
                What would you like
                <br className="hidden sm:block" /> to make happen?
              </h2>
              <p className="mt-4 max-w-[520px] text-[14px] leading-6 text-[#776d83]">
                Bring a question, a half-formed idea, or a big plan. We can figure out the next step together.
              </p>

              {showSuggestions && (
                <div className="mt-9 grid gap-2.5 sm:grid-cols-3">
                  {SUGGESTIONS.map((suggestion, index) => (
                    <button
                      key={suggestion.title}
                      type="button"
                      onClick={() => void onSend(suggestion.prompt)}
                      disabled={isSending}
                      className="group rounded-[17px] border border-[#e7e1ed] bg-white/80 p-4 text-left transition hover:-translate-y-0.5 hover:border-[#cbb9e4] hover:bg-white hover:shadow-[0_10px_26px_-18px_rgba(92,50,166,0.4)]"
                    >
                      <span
                        className={`mb-4 flex size-8 items-center justify-center rounded-[11px] ${
                          index === 0
                            ? "bg-[#fce8f3] text-[#c35b91]"
                            : index === 1
                              ? "bg-[#e6f0ff] text-[#4e7ec7]"
                              : "bg-[#eee7fb] text-[#7448bc]"
                        }`}
                      >
                        {index === 0 ? (
                          <Sparkles className="size-4" />
                        ) : index === 1 ? (
                          <ArrowDown className="size-4" />
                        ) : (
                          <ArrowUp className="size-4" />
                        )}
                      </span>
                      <span className="block text-[12px] font-bold text-[#352b43]">
                        {suggestion.title}
                      </span>
                      <span className="mt-1 block text-[11px] leading-[17px] text-[#8a8095]">
                        Start with a simple prompt
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-[820px] flex-col gap-7">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isSending && (
                <article className="flex items-center gap-3">
                  <TokiOrb size="sm" active />
                  <div>
                    <p className="text-[11px] font-bold text-[#7955ad]">
                      {activeMode === "decider"
                        ? "Perplexity Decider is analyzing the request"
                        : activeMode === "gemini"
                        ? "Gemini is responding"
                        : activeMode === "glm"
                          ? "GLM 5.3 Flash is responding"
                          : activeMode === "muse"
                            ? "Muse Ember 1.1 is responding"
                              : activeMode === "nemotron"
                                ? "Nemotron 3.5 Lightning is responding"
                            : "Further is coordinating both model groups"}
                    </p>
                    <p className="mt-1 text-[12px] text-[#8a8095]">
                      {getModelName(runningModelMode ?? modelMode)}
                    </p>
                  </div>
                </article>
              )}
            </div>
          )}
        </div>

        {showScrollButton && (
          <button
            type="button"
            onClick={() =>
              scrollAreaRef.current?.scrollTo({
                top: scrollAreaRef.current.scrollHeight,
                behavior: "smooth",
              })
            }
            className="absolute bottom-5 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-[#e2dbee] bg-white text-[#5c32a6] shadow-md"
            aria-label="Scroll to latest message"
          >
            <ArrowDown className="size-4" />
          </button>
        )}

        <div className="shrink-0 px-4 pb-4 pt-2 sm:px-8 sm:pb-6">
          {errorMessage && (
            <div
              role="alert"
              className="mx-auto mb-2 flex w-full max-w-[820px] items-start gap-2 rounded-[14px] border border-[#f1c7d0] bg-[#fff4f5] px-3.5 py-2.5 text-[12px] leading-5 text-[#8f344b]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          <form
            onSubmit={submitMessage}
            className="mx-auto w-full max-w-[820px] rounded-[22px] border border-[#e2dbee] bg-white p-2.5 shadow-[0_12px_36px_-25px_rgba(54,34,81,0.45)] transition focus-within:border-[#c8b3e4] focus-within:shadow-[0_14px_38px_-24px_rgba(92,50,166,0.35)]"
          >
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                event.target.style.height = "auto";
                event.target.style.height = `${Math.min(event.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={isSending}
              placeholder={
                modelMode === "decider"
                  ? "Describe the request you want analyzed..."
                  : `Message about ${project.name}...`
              }
              aria-label="Write a message"
              className="max-h-40 min-h-[48px] w-full resize-none bg-transparent px-3 py-3 text-[14px] leading-6 text-[#30283a] outline-none placeholder:text-[#a49bac]"
            />
            <div className="flex items-center justify-between border-t border-[#f0edf3] px-1 pt-2">
              <div className="relative flex items-center gap-2 pl-1">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={modelPickerOpen}
                  onClick={() => setModelPickerOpen((open) => !open)}
                  className="flex max-w-[190px] items-center gap-1.5 rounded-full bg-[#f5f1fa] px-2.5 py-1.5 text-[10px] font-bold text-[#68419f] transition hover:bg-[#eee7fb]"
                >
                  <Sparkles className="size-3 shrink-0" />
                  <span className="truncate">Toki Moki Hypervesion</span>
                  <ChevronDown className={`size-3 shrink-0 opacity-60 transition-transform ${modelPickerOpen ? "rotate-180" : ""}`} />
                </button>
                {modelPickerOpen && (
                  <div
                    aria-label="Model settings"
                    className="absolute bottom-full left-0 z-30 mb-2 w-[250px] rounded-[17px] border border-[#e2dbee] bg-white p-2 shadow-[0_18px_42px_-14px_rgba(32,24,45,0.3)]"
                  >
                    <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-extrabold uppercase tracking-[1.2px] text-[#8a8095]">
                      Model settings
                    </p>
                    <label className="block px-2.5 py-2 text-[10px] font-semibold text-[#776d83]">
                      Response mode
                      <select
                        aria-label="Response mode"
                        value={modelMode}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (value === "decider" || value === "further" || value === "gemini" || value === "glm" || value === "muse" || value === "nemotron") {
                            onModelModeChange(value);
                          }
                        }}
                        className="mt-1.5 w-full rounded-lg border border-[#e8e2ee] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#40384b] outline-none focus:border-[#7955ad]"
                      >
                        <option value="decider">Perplexity Decider Flash V1.3 · Decisions</option>
                        <option value="further">Further · Claude + Gemini</option>
                        <option value="gemini">Gemini only · Google API</option>
                        <option value="glm">GLM 5.3 Flash · Ollama Cloud</option>
                        <option value="muse">Muse Ember 1.1 · OpenRouter</option>
                        <option value="nemotron">Nemotron 3.5 Lightning · OpenRouter</option>
                      </select>
                    </label>
                    <div className="mx-2.5 rounded-lg bg-[#f5f1fa] px-2.5 py-2 text-[10px]">
                      <p className="font-bold text-[#68419f]">
                        {runningModelMode ? "Running now" : "Selected model"}
                      </p>
                      <p className="mt-0.5 text-[#40384b]">
                        {getModelName(runningModelMode ?? modelMode)}
                      </p>
                      {runningModelMode && runningModelMode !== modelMode && (
                        <p className="mt-1 text-[#776d83]">
                          Next message: {getModelName(modelMode)}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-nowrap items-center gap-x-1.5 whitespace-nowrap px-2.5 py-2 text-[11px] font-semibold text-[#40384b]">
                      {modelGroups.map((model, index) => (
                        <div key={model} className="flex items-center gap-1.5">
                          {index > 0 && (
                            <span aria-hidden="true" className="text-[#a49bac]">+</span>
                          )}
                          <span className="rounded-full bg-[#f5f1fa] px-2.5 py-1.5">
                            {model}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="px-2.5 py-1 text-[10px] leading-[16px] text-[#776d83]">
                      {modelMode === "decider"
                        ? "Returns structured request type, best next step, and urgency analysis; it does not generate conversational answers."
                        : modelMode === "gemini"
                        ? "Uses Gemini through Google's official API with a server-side Google API key."
                        : modelMode === "glm"
                          ? "Uses GLM 5.3 Flash through Ollama Cloud with a server-side API key."
                          : modelMode === "muse"
                            ? "Uses Muse Ember 1.1 through OpenRouter with a server-side API key."
                            : modelMode === "nemotron"
                              ? "Uses NVIDIA Nemotron 3.5 Lightning through OpenRouter with a server-side API key."
                            : "Hypervesion is not a model. Further connects Claude and Gemini so they can work together."}
                    </p>
                    {modelMode === "further" && (
                      <>
                        <div className="my-1.5 h-px bg-[#eeeaf2]" />
                        <div className="flex items-center gap-2 px-2.5 py-2 text-[10px] font-semibold text-[#776d83]">
                          <ShieldCheck className="size-3.5 text-[#7955ad]" />
                          Managed by Toki Moki Further
                        </div>
                      </>
                    )}
                  </div>
                )}
                <span className="hidden text-[10px] text-[#aaa1b1] sm:inline">
                  Shift + Enter for a new line
                </span>
              </div>
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                aria-label="Send message"
                className="flex size-9 items-center justify-center rounded-full bg-[#5c32a6] text-white transition hover:bg-[#4e288f] disabled:cursor-not-allowed disabled:bg-[#d8cceb] disabled:text-white/80"
              >
                {isSending ? (
                  <LoaderCircle className="size-[18px] animate-spin" />
                ) : (
                  <ArrowUp className="size-[18px]" />
                )}
              </button>
            </div>
          </form>
          <p className="mx-auto mt-2.5 max-w-[820px] text-center text-[10px] text-[#a198aa]">
            {modelMode === "decider"
              ? "Perplexity Decider · Structured decision analysis"
              : modelMode === "gemini"
              ? "Gemini via Google API · Chats stay organized by project"
              : modelMode === "glm"
                ? "GLM 5.3 Flash via Ollama Cloud · Chats stay organized by project"
                : modelMode === "muse"
                  ? "Muse Ember 1.1 via OpenRouter · Chats stay organized by project"
                  : modelMode === "nemotron"
                    ? "Nemotron 3.5 Lightning via OpenRouter · Chats stay organized by project"
                  : "Further coordinates both model groups · Chats stay organized by project"}
          </p>
        </div>
      </div>
    </main>
  );
}
