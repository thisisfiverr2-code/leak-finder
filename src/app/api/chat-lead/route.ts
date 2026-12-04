import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { appendChatLeadToSheet } from "@/lib/sheets";
import { EMAIL_RE } from "@/lib/chatbot";

/**
 * POST /api/chat-lead, save a chat lead for Daniel.
 * Body: { email, message? }. The chatbot posts here when a visitor
 * types an email address so Daniel can follow up.
 * Save: Google Sheets first (same Sheet as audit submissions, marked
 * as a chat lead), local data/chat-leads.jsonl fallback when Sheets
 * is not configured. Never invents any other data.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; message?: string };
    const email = (body.email ?? "").trim();
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
    }
    const message = (body.message ?? "").slice(0, 500);
    const saved = await appendChatLeadToSheet(email, message);

    if (!saved.ok) {
      const dir = path.join(process.cwd(), "data");
      await fs.mkdir(dir, { recursive: true });
      const line =
        JSON.stringify({ at: new Date().toISOString(), source: "chat", email, message }) + "\n";
      await fs.appendFile(path.join(dir, "chat-leads.jsonl"), line, "utf8");
      console.warn("[chat-lead] Sheets unavailable, saved locally:", saved.reason);
      return NextResponse.json({ ok: true, savedToSheet: false, fallback: "local-jsonl", reason: saved.reason });
    }
    return NextResponse.json({ ok: true, savedToSheet: true });
  } catch (err) {
    console.error("[chat-lead] failed:", err);
    return NextResponse.json({ error: "Could not save chat lead." }, { status: 500 });
  }
}
