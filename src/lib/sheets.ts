/**
 * Google Sheets, save every audit submission for Daniel.
 *
 * Best-effort: if GOOGLE_SHEET_ID / service-account env vars are not
 * set, this logs a warning and returns { ok: false, reason } instead
 * of crashing the audit. The API route then falls back to saving the
 * submission to a local JSON file (see /api/submit/route.ts) so no
 * lead is ever lost silently.
 *
 * Sheet columns (create them in row 1, in this order):
 *  timestamp | name | email | linkedin_url | website | socials_json |
 *  lead_magnets | funnels | score | gaps | profile_fetched | screenshot_uploaded |
 *  youtube_rank | youtube_subscribers | youtube_views | youtube_videos | youtube_last_upload_days
 *  found_online_pct | converts_audience_pct | found_by_new_pct |
 *  views_json | monetisation_json | instagram_followers | tiktok_followers |
 *  tiktok_avg_views | facebook_followers | youtube_avg_views | monetisation_summary
 * socials_json records the exact status per platform:
 *  "link" | "not_using" | "dont_have", so Daniel can see at a glance
 *  which channels a coach locked as "Not using this for work".
 * views_json / monetisation_json are the full per-platform views and
 * monetisation objects (JSON), so Daniel can see followers, avg views
 * and which money methods each channel has without opening the app.
 */

import { google } from "googleapis";
import type { AuditFormInput, AuditResult } from "./types";

export const SHEET_COLUMNS = [
  "timestamp",
  "name",
  "email",
  "linkedin_url",
  "website",
  "socials_json",
  "lead_magnets",
  "funnels",
  "score",
  "gaps",
  "profile_fetched",
  "screenshot_uploaded",
  "youtube_rank",
  "youtube_subscribers",
  "youtube_views",
  "youtube_videos",
  "youtube_last_upload_days",
  "found_online_pct",
  "converts_audience_pct",
  "found_by_new_pct",
  "views_json",
  "monetisation_json",
  "instagram_followers",
  "tiktok_followers",
  "tiktok_avg_views",
  "facebook_followers",
  "youtube_avg_views",
  "monetisation_summary",
] as const;

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!email || !key || !sheetId) return null;
  // In Vercel, paste the private key with \n line breaks, convert back.
  const privateKey = key.replace(/\\n/g, "\n");
  const auth = new google.auth.JWT({ email, key: privateKey, scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
  return { auth, sheetId };
}

/**
 * Chat lead from the free chatbot: a visitor typed their email so
 * Daniel can follow up. Saved to the same Sheet as audit submissions,
 * aligned to SHEET_COLUMNS, with the chat message in the gaps column
 * so Daniel can see it came from the chat. Best-effort, like the
 * audit save: returns { ok: false } when Sheets is not configured,
 * and the route falls back to a local JSONL file.
 */
export async function appendChatLeadToSheet(email: string, message: string): Promise<{ ok: boolean; reason?: string }> {
  const cfg = getAuth();
  if (!cfg) {
    return { ok: false, reason: "Google Sheets is not configured (missing GOOGLE_SHEET_ID / service-account env vars)." };
  }
  try {
    const sheets = google.sheets({ version: "v4", auth: cfg.auth });
    const values: string[] = new Array(SHEET_COLUMNS.length).fill("");
    values[0] = new Date().toISOString();
    values[2] = email;
    values[5] = JSON.stringify({ source: "chat" });
    values[9] = `Chat lead: ${message.slice(0, 500)}`;
    await sheets.spreadsheets.values.append({
      spreadsheetId: cfg.sheetId,
      range: "A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [values] },
    });
    return { ok: true };
  } catch (err) {
    console.error("[sheets] chat lead append failed:", err);
    return { ok: false, reason: "Google Sheets append failed, see server logs." };
  }
}

/**
 * Read the most recent audit rows for the AZA email pipeline. The
 * pipeline (a background check run by AZA, not by the app) polls
 * GET /api/pending, which calls this, to find audits whose full
 * report has not been emailed yet. Returns the rows newest-first,
 * each as an object keyed by the SHEET_COLUMNS header names. Rows
 * that are not audits (chat leads, test rows) are still returned;
 * the pipeline filters them by email and timestamp.
 */
export async function readRecentAudits(limit = 30): Promise<Array<Record<string, string>>> {
  const cfg = getAuth();
  if (!cfg) return [];
  try {
    const sheets = google.sheets({ version: "v4", auth: cfg.auth });
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: cfg.sheetId,
      range: "A1:AB1000",
    });
    const rows = (res.data.values ?? []) as string[][];
    if (rows.length < 2) return [];
    const headers = rows[0];
    const data = rows.slice(1);
    const out = data
      .map((r) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h] = r[i] ?? "";
        });
        return obj;
      })
      .filter((o) => o.timestamp && o.email)
      .reverse()
      .slice(0, limit);
    return out;
  } catch (err) {
    console.error("[sheets] read failed:", err);
    return [];
  }
}

export async function appendToSheet(input: AuditFormInput, result: AuditResult): Promise<{ ok: boolean; reason?: string }> {
  const cfg = getAuth();
  if (!cfg) {
    return { ok: false, reason: "Google Sheets is not configured (missing GOOGLE_SHEET_ID / service-account env vars)." };
  }
  try {
    const sheets = google.sheets({ version: "v4", auth: cfg.auth });
    const values = [
      new Date().toISOString(),
      input.name,
      input.email,
      input.linkedinUrl,
      input.websiteStatus === "link" ? input.websiteUrl : "Don't have",
      JSON.stringify(input.socials),
      input.leadMagnetsStatus === "link" ? input.leadMagnets : "Don't have",
      input.funnelsStatus === "link" ? input.funnels : "Don't have",
      result.score,
      result.gaps.map((g) => g.title).join(" | "),
      result.profileFetched ? "yes" : "no",
      input.screenshotUploaded ? "yes" : "no",
      result.youtube?.rankLabel ?? "",
      result.youtube?.subscriberCount ?? "",
      result.youtube?.viewCount ?? "",
      result.youtube?.videoCount ?? "",
      result.youtube?.daysSinceLastUpload ?? "",
      result.visibility.foundOnline,
      result.visibility.convertsAudience,
      result.visibility.foundByNew,
      JSON.stringify(result.platformViews ?? []),
      JSON.stringify(result.monetisation ?? []),
      result.platformViews?.find((v) => v.platform === "instagram")?.followers ?? "",
      result.platformViews?.find((v) => v.platform === "tiktok")?.followers ?? "",
      result.platformViews?.find((v) => v.platform === "tiktok")?.avgViewsPerVideo ?? "",
      result.platformViews?.find((v) => v.platform === "facebook")?.followers ?? "",
      result.youtube?.avgViewsPerVideo ?? "",
      (result.monetisation ?? [])
        .map((m) => `${m.platform}: ${m.hasAny ? m.methodsFound.join(", ") : "no monetisation"}`)
        .join(" | "),
    ];
    await sheets.spreadsheets.values.append({
      spreadsheetId: cfg.sheetId,
      range: "A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [values] },
    });
    return { ok: true };
  } catch (err) {
    console.error("[sheets] append failed:", err);
    return { ok: false, reason: "Google Sheets append failed, see server logs." };
  }
}
