"use client";

/**
 * Leak Finder chatbot, simple and free.
 *
 * Floating chat button, bottom right, on every page (mounted in the
 * root layout). Rule based answers only, from src/lib/chatbot.ts, no
 * LLM call, no API key, no third party service.
 *
 * Colours come from CSS variables (--chat-*) defined in globals.css,
 * so the panel follows the Light / Dark theme toggle. Each var has a
 * light fallback here, so the panel still looks right if the theme
 * variables are not set yet.
 *
 * If the visitor types an email address, it is saved as a chat lead
 * via POST /api/chat-lead so Daniel can follow up.
 *
 * No em dashes anywhere in the copy, Daniel's rule.
 */

import { useEffect, useRef, useState } from "react";
import { EXPERT } from "@/config";
import {
  CHAT_GREETING,
  CHAT_QUICK_BUTTONS,
  extractEmail,
  getChatReply,
  type ChatAction,
} from "@/lib/chatbot";

type Message = {
  from: "bot" | "user";
  text: string;
  actions?: ChatAction[];
};

function goToAudit() {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/") {
    document.getElementById("start-audit")?.scrollIntoView({ behavior: "smooth" });
  } else {
    window.location.href = "/audit";
  }
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ from: "bot", text: CHAT_GREETING }]);
  const [input, setInput] = useState("");
  const [savingLead, setSavingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  function pushBot(text: string, actions?: ChatAction[]) {
    setMessages((prev) => [...prev, { from: "bot", text, actions }]);
  }

  async function saveLead(email: string, context: string) {
    if (leadSaved || savingLead) return;
    setSavingLead(true);
    try {
      const res = await fetch("/api/chat-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message: context }),
      });
      if (res.ok) {
        setLeadSaved(true);
        pushBot("Thanks, I saved your email. Daniel will follow up with you there.");
      } else {
        pushBot("I could not save that email just now. Please email Daniel directly at " + EXPERT.EMAIL + ".");
      }
    } catch {
      pushBot("I could not save that email just now. Please email Daniel directly at " + EXPERT.EMAIL + ".");
    } finally {
      setSavingLead(false);
    }
  }

  function handleUserText(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { from: "user", text }]);

    // "Start my audit" is an action, not a question.
    if (text.toLowerCase() === "start my audit") {
      pushBot("Great, let us start. Add your name and website, then pick your socials.");
      setOpen(false);
      setTimeout(goToAudit, 300);
      return;
    }

    // "Book a call with Daniel" opens Calendly and answers in the chat.
    if (text.toLowerCase() === "book a call with daniel") {
      window.open(EXPERT.CALENDLY_URL, "_blank", "noopener");
    }

    const email = extractEmail(text);
    const reply = getChatReply(text);
    pushBot(reply.text, reply.actions);

    if (email) {
      void saveLead(email, text);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = input;
    setInput("");
    handleUserText(value);
  }

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3"
      aria-label="LeakFinder chat"
    >
      {open && (
        <div
          role="dialog"
          aria-label="Ask LeakFinder"
          className="flex w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl shadow-2xl"
          style={{
            background: "var(--chat-panel-bg, #fffef9)",
            color: "var(--chat-panel-text, #0a0a0a)",
            border: "1px solid var(--chat-panel-border, #e5e0d0)",
            height: "min(480px, calc(100dvh - 110px))",
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ background: "#0a5c2e", color: "#ffffff" }}
          >
            <div>
              <p className="text-sm font-bold leading-tight">Ask LeakFinder</p>
              <p className="text-xs opacity-80">Replies instantly, no waiting</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-lg font-bold hover:bg-white/10"
            >
              X
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className="max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed"
                  style={
                    m.from === "user"
                      ? { background: "var(--chat-user-bg, #0e7a3d)", color: "var(--chat-user-text, #ffffff)" }
                      : { background: "var(--chat-bot-bg, #eef4ee)", color: "var(--chat-bot-text, #0a0a0a)" }
                  }
                >
                  <p>{m.text}</p>
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.actions.map((a) => (
                        <a
                          key={a.label}
                          href={a.href}
                          {...(a.external ? { target: "_blank", rel: "noopener" } : {})}
                          onClick={() => {
                            if (a.href === "#start-audit") {
                              setOpen(false);
                              setTimeout(goToAudit, 200);
                            }
                          }}
                          className="rounded-full px-3 py-1.5 text-xs font-semibold"
                          style={{ background: "#d4a017", color: "#0a0a0a" }}
                        >
                          {a.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {savingLead && (
              <div className="flex justify-start">
                <div
                  className="rounded-2xl px-3 py-2 text-sm"
                  style={{ background: "var(--chat-bot-bg, #eef4ee)", color: "var(--chat-bot-text, #0a0a0a)" }}
                >
                  Saving your email for Daniel...
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 px-3 pb-2">
            {CHAT_QUICK_BUTTONS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => handleUserText(q.message)}
                className="min-h-[36px] rounded-full px-3 py-1.5 text-xs font-semibold"
                style={{
                  background: "var(--chat-quick-bg, #ffffff)",
                  color: "var(--chat-quick-text, #0a5c2e)",
                  border: "1px solid var(--chat-quick-border, #0e7a3d)",
                }}
              >
                {q.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t px-3 py-2"
            style={{ borderColor: "var(--chat-panel-border, #e5e0d0)" }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a question, or your email..."
              aria-label="Type a message"
              className="min-h-[44px] flex-1 rounded-full px-3 text-sm outline-none"
              style={{
                background: "var(--chat-input-bg, #ffffff)",
                color: "var(--chat-input-text, #0a0a0a)",
                border: "1px solid var(--chat-panel-border, #e5e0d0)",
              }}
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ background: "#0e7a3d" }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close chat" : "Open chat, ask LeakFinder"}
        className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-105"
        style={{ background: "#0e7a3d" }}
      >
        {open ? (
          <span className="text-xl font-bold" aria-hidden="true">X</span>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z"
              fill="currentColor"
            />
            <circle cx="8.5" cy="11.5" r="1.3" fill="#0e7a3d" />
            <circle cx="12" cy="11.5" r="1.3" fill="#0e7a3d" />
            <circle cx="15.5" cy="11.5" r="1.3" fill="#0e7a3d" />
          </svg>
        )}
      </button>
    </div>
  );
}
