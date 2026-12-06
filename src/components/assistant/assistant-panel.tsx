"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, MessageSquareText, SendHorizontal, Trash2, X } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; source?: "grok" | "ledger" };

const MAX_LENGTH = 1000;
const HISTORY_SENT = 10;
const HISTORY_KEPT = 60;
const storageKey = (userId: string) => `bb-assistant:${userId}`;

/** Chat history lives in this browser, per signed-in user, so it survives reloads and navigation. */
function loadHistory(userId: string): Message[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey(userId)) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((m): m is Message => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
      : [];
  } catch {
    return [];
  }
}

const SUGGESTIONS = {
  owner: ["How much do I still owe?", "What is waiting on me?", "Show the change orders", "Kaam kahan tak pohncha?"],
  contractor: ["What is waiting on me?", "Which payments are unconfirmed?", "Show the milestones", "Kitna baqaya hai?"],
} as const;

/** Renders **bold** and "- " bullets without injecting HTML. */
function Formatted({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong> : part,
    );
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        return bullet ? (
          <p key={i} className="flex gap-2 pl-1">
            <span aria-hidden className="text-brick">•</span>
            <span>{bold(bullet[1])}</span>
          </p>
        ) : (
          <p key={i}>{bold(line)}</p>
        );
      })}
    </div>
  );
}

export function AssistantPanel({ userId, userName, role }: { userId: string; userName: string; role: "owner" | "contractor" }) {
  const pathname = usePathname();
  const projectId = pathname.match(/^\/projects\/([0-9a-f-]{36})/i)?.[1];
  const [open, setOpen] = useState(false);
  // The panel starts closed, so restoring history here never changes the server-rendered HTML.
  const [messages, setMessages] = useState<Message[]>(() => loadHistory(userId));
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(userId), JSON.stringify(messages.slice(-HISTORY_KEPT)));
    } catch {
      // Storage full or blocked (private mode): the chat still works, it just won't be remembered.
    }
  }, [messages, userId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(text: string) {
    const content = text.trim().slice(0, MAX_LENGTH);
    if (!content || pending) return;
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          messages: next.slice(-HISTORY_SENT).map(({ role: r, content: c }) => ({ role: r, content: c })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message ?? "The assistant could not answer.");
      setMessages((m) => [...m, { role: "assistant", content: data.reply, source: data.source }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The assistant could not answer.");
      setDraft(content); // keep the question so it can be resent
      setMessages((m) => m.slice(0, -1));
    } finally {
      setPending(false);
    }
  }

  const firstName = userName.split(" ")[0];

  return (
    <div className="no-print">
      {open ? (
        <section
          role="dialog"
          aria-label="Project assistant"
          className="fixed inset-x-3 bottom-3 z-50 flex h-[min(36rem,calc(100svh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-[0_30px_80px_-30px_rgba(40,20,5,0.55)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[24rem]"
        >
          <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-display text-2xl leading-none text-ink">Ask your ledger</h2>
              <p className="mt-1 text-xs text-muted">
                Answers from {projectId ? "this project's" : "your projects'"} live data
              </p>
            </div>
            <div className="flex items-center gap-1">
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Clear this chat history?")) setMessages([]);
                }}
                aria-label="Clear chat history"
                title="Clear chat history"
                className="grid size-8 place-items-center rounded-md text-muted hover:bg-paper hover:text-bad focus-visible:outline-2 focus-visible:outline-blueprint"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="grid size-8 place-items-center rounded-md text-muted hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-blueprint"
            >
              <X className="size-4" />
            </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed" aria-live="polite">
            {messages.length === 0 ? (
              <div>
                <p className="text-ink">
                  Salaam {firstName}. Ask about money owed, change orders, milestones or payments — I read the
                  numbers straight from your project.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {SUGGESTIONS[role].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs text-ink hover:border-brick hover:text-brick focus-visible:outline-2 focus-visible:outline-blueprint"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {messages.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-3 py-2 text-paper">
                  {m.content}
                </p>
              ) : (
                <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-sm bg-paper px-3 py-2 text-ink">
                  <Formatted text={m.content} />
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                    {m.source === "grok" ? "Grok · from your live data" : "From your ledger"}
                  </p>
                </div>
              ),
            )}
            {pending ? (
              <p className="flex items-center gap-2 text-xs text-muted">
                <Loader2 className="size-3.5 animate-spin" aria-hidden /> Reading your project…
              </p>
            ) : null}
            {error ? <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-xs text-bad">{error} Try again.</p> : null}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
            className="flex items-end gap-2 border-t border-line p-3"
          >
            <label htmlFor="assistant-input" className="sr-only">Your question</label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={MAX_LENGTH}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send(draft);
                }
              }}
              placeholder="e.g. Kitna baqaya hai?"
              className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-blueprint focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending || !draft.trim()}
              aria-label="Send question"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-brick text-paper hover:bg-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint"
            >
              <SendHorizontal className="size-4" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-medium text-paper shadow-[0_18px_40px_-18px_rgba(40,20,5,0.7)] hover:bg-brick focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint sm:right-6 sm:bottom-6"
        >
          <MessageSquareText className="size-4" aria-hidden /> Ask your ledger
        </button>
      )}
    </div>
  );
}
