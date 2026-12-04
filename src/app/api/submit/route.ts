import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { appendToSheet } from "@/lib/sheets";
import { runAudit } from "@/lib/audit";
import type { AuditFormInput } from "@/lib/types";

/**
 * POST /api/submit, save a submission to Google Sheets.
 * Body: AuditFormInput (+ optional profile data is re-derived from the form).
 * Fallback: if Sheets is not configured, append the row to
 * data/submissions.jsonl in the project so no lead is lost. On Vercel
 * that file is ephemeral, treat it as a safety net only, and configure
 * Google Sheets for production (see README.md).
 */
export async function POST(req: Request) {
  try {
    const input = (await req.json()) as AuditFormInput;
    if (!input.email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }
    const result = runAudit(input, null);
    const saved = await appendToSheet(input, result);

    if (!saved.ok) {
      const dir = path.join(process.cwd(), "data");
      await fs.mkdir(dir, { recursive: true });
      const line = JSON.stringify({ at: new Date().toISOString(), input, score: result.score, gaps: result.gaps.map((g) => g.title) }) + "\n";
      await fs.appendFile(path.join(dir, "submissions.jsonl"), line, "utf8");
      console.warn("[submit] Sheets unavailable, saved locally:", saved.reason);
      return NextResponse.json({ ok: true, savedToSheet: false, fallback: "local-jsonl", reason: saved.reason });
    }
    return NextResponse.json({ ok: true, savedToSheet: true });
  } catch (err) {
    console.error("[submit] failed:", err);
    return NextResponse.json({ error: "Could not save submission." }, { status: 500 });
  }
}
