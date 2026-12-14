import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Menu,
  Plus,
  Sparkles,
} from "lucide-react";
import type { ChatMessage, Project } from "../types";
import TokiOrb from "./TokiOrb";

const SUGGESTIONS = [
  { title: "Help me brainstorm", prompt: "Help me brainstorm a few fresh ideas for this project." },
  { title: "Make a project plan", prompt: "Help me turn this project into a clear, practical plan." },
  { title: "Write a first draft", prompt: "Help me write a strong first draft for this project." },
];

interface ChatViewProps {
  project: Project;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onOpenSidebar: () => void;
  onNewChat: () => void;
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
          {isUser ? "You" : "Toki Moki · Preview"}
        </p>
        <div
          className={`rounded-[20px] px-4 py-3.5 text-left text-[14px] leading-[1.75] ${
            isUser
              ? "rounded-tr-md bg-[#eee7fb] text-[#35264d]"
              : "rounded-tl-md border border-[#ebe6f1] bg-white text-[#40384b] shadow-[0_5px_16px_-12px_rgba(32,24,45,0.3)]"
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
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
}: ChatViewProps) {
  const [draft, setDraft] = useState("");
  const [showScrollButton, setShowScrollButton] = useState(false);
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
    onSend(message);
    setDraft("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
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
            <p className="text-[10px] font-semibold text-[#948a9f]">Project chat</p>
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

              <div className="mt-9 grid gap-2.5 sm:grid-cols-3">
                {SUGGESTIONS.map((suggestion, index) => (
                  <button
                    key={suggestion.title}
                    type="button"
                    onClick={() => onSend(suggestion.prompt)}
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
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-[820px] flex-col gap-7">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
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
              placeholder={`Message about ${project.name}...`}
              aria-label="Write a message"
              className="max-h-40 min-h-[48px] w-full resize-none bg-transparent px-3 py-3 text-[14px] leading-6 text-[#30283a] outline-none placeholder:text-[#a49bac]"
            />
            <div className="flex items-center justify-between border-t border-[#f0edf3] px-1 pt-2">
              <div className="flex items-center gap-2 pl-1">
                <span className="flex items-center gap-1.5 rounded-full bg-[#f5f1fa] px-2.5 py-1.5 text-[10px] font-bold text-[#68419f]">
                  <Sparkles className="size-3" />
                  Toki Moki
                  <ChevronDown className="size-3 opacity-60" />
                </span>
                <span className="hidden text-[10px] text-[#aaa1b1] sm:inline">
                  Shift + Enter for a new line
                </span>
              </div>
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="flex size-9 items-center justify-center rounded-full bg-[#5c32a6] text-white transition hover:bg-[#4e288f] disabled:cursor-not-allowed disabled:bg-[#d8cceb] disabled:text-white/80"
              >
                <ArrowUp className="size-[18px]" />
              </button>
            </div>
          </form>
          <p className="mx-auto mt-2.5 max-w-[820px] text-center text-[10px] text-[#a198aa]">
            Preview mode · Your ideas stay organized by project
          </p>
        </div>
      </div>
    </main>
  );
}
