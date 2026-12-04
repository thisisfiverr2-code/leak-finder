"use client";

import { useState } from "react";
import { EXPERT } from "@/config";

/** Message an Expert, opens LinkedIn / Email / Call Booking choices. */
export default function ExpertModal({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const mailto = `mailto:${EXPERT.EMAIL}?subject=${encodeURIComponent("I just ran my Leak Finder audit")}&body=${encodeURIComponent(
    "Hi Daniel,\n\nI just ran the audit and I would like help fixing my leaks.\n\nMy LinkedIn: \nMy biggest leak: \n\nThanks!"
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Message an expert">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-navy-900">Message an expert</h2>
            <p className="mt-1 text-sm text-slate-600">
              Talk to {EXPERT.name}, {EXPERT.role}. Pick the way that suits you best.
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-slate-100 px-3 py-1 text-slate-600 hover:bg-slate-200">
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <a
            href={EXPERT.LINKEDIN_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-gold-500 hover:bg-amber-50"
          >
            <span><span className="block font-semibold text-navy-900">LinkedIn</span><span className="text-sm text-slate-500">Connect and send a message</span></span>
            <span className="text-gold-600">→</span>
          </a>

          <a
            href={mailto}
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-gold-500 hover:bg-amber-50"
          >
            <span><span className="block font-semibold text-navy-900">Email</span><span className="text-sm text-slate-500">{EXPERT.EMAIL}</span></span>
            <span className="text-gold-600">→</span>
          </a>

          <a
            href={EXPERT.CALENDLY_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-gold-500 bg-navy-900 px-4 py-3 text-white hover:bg-navy-800"
          >
            <span><span className="block font-semibold">Book a call</span><span className="text-sm text-slate-300">Pick a time that suits you</span></span>
            <span className="text-gold-300">→</span>
          </a>

          {EXPERT.WHATSAPP_NUMBER ? (
            <a
              href={`https://wa.me/${EXPERT.WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-gold-500 hover:bg-amber-50"
            >
              <span><span className="block font-semibold text-navy-900">WhatsApp</span><span className="text-sm text-slate-500">Chat directly</span></span>
              <span className="text-gold-600">→</span>
            </a>
          ) : null}
        </div>

        <button
          onClick={() => {
            navigator.clipboard?.writeText(EXPERT.EMAIL).catch(() => undefined);
            setCopied(true);
          }}
          className="mt-4 w-full rounded-lg bg-slate-100 py-2 text-sm text-slate-700 hover:bg-slate-200"
        >
          {copied ? "Email copied" : "Copy Daniel's email address"}
        </button>
        <p className="mt-3 text-center text-xs text-slate-500">
          Edit these links in one place: <code>src/config.ts</code>
        </p>
      </div>
    </div>
  );
}
