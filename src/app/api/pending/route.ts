import { NextResponse } from "next/server";
import { readRecentAudits } from "@/lib/sheets";

/**
 * GET /api/pending
 * Returns the most recent audit rows from the Google Sheet, newest
 * first, for the AZA email pipeline. AZA polls this every 1-2 minutes
 * to find audits whose full report has not been emailed yet, then
 * researches LinkedIn and sends the report. AZA tracks which rows it
 * has already emailed in its own state file, so this endpoint just
 * returns recent rows and does not mark anything as sent.
 *
 * Query: ?limit=30 (default 30, max 100).
 * Returns: { audits: [...] } where each audit is an object keyed by
 * the Sheet column headers (timestamp, name, email, linkedin_url,
 * website, socials_json, lead_magnets, funnels, score, gaps,
 * profile_fetched, screenshot_uploaded, youtube_rank, ...).
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") ?? "30", 10) || 30, 1), 100);
    const audits = await readRecentAudits(limit);
    return NextResponse.json({ audits });
  } catch (err) {
    console.error("[pending] failed:", err);
    return NextResponse.json({ audits: [] }, { status: 500 });
  }
}
