import { NextResponse } from "next/server";
import { fetchYouTubeRank } from "@/lib/youtube";
import { fetchPublicSocialProfile, fetchSocialProfile } from "@/lib/socials";
import { runAudit } from "@/lib/audit";
import { appendToSheet } from "@/lib/sheets";
import type { SocialKey } from "@/config";
import type { AuditFormInput, PublicSocialFetch, YouTubeRank } from "@/lib/types";

/**
 * POST /api/audit
 * Body: AuditFormInput
 * 1. Validate email + LinkedIn URL (email is required before results).
 * 2. Run the fast social reads (YouTube rank, Instagram / Facebook /
 *    X / TikTok, FREE FIRST). LinkedIn is NOT read here: the live
 *    LinkedIn lookup is slow (Bright Data can take 60-90s) and
 *    Vercel Hobby kills functions at 60s, so waiting for it traps the
 *    coach on a loading screen. Instead the audit is computed fast
 *    from the form answers and the fast social reads, saved to the
 *    Sheet, and AZA researches LinkedIn in the background and emails
 *    the full report within 3-5 minutes. No screenshot prompt here
 *    either, the pipeline handles LinkedIn, and if it cannot be read
 *    the email asks for a screenshot or a call.
 * 3. Run the rule-based audit (works even with no profile data).
 * 4. Save to Google Sheet (best-effort, never blocks the result).
 * Returns: { result, profileFetched, needsScreenshot, savedToSheet }
 * profileFetched is always false here (LinkedIn is researched by AZA),
 * needsScreenshot is always false (no screenshot step in the app).
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<AuditFormInput>;
    if (!body.email || !/.+@.+\..+/.test(body.email)) {
      return NextResponse.json({ error: "A valid email is required to see your results." }, { status: 400 });
    }
    // LinkedIn is the main social, but a coach may have locked it as
    // "Not using this for work" / "Don't have" on its own page, then
    // the audit runs on their other answers instead of failing.
    const linkedinLocked =
      (body.socials as AuditFormInput["socials"] | undefined)?.linkedin?.status !== "link";
    if (!linkedinLocked && (!body.linkedinUrl || !body.linkedinUrl.includes("linkedin.com"))) {
      return NextResponse.json({ error: "Please paste a valid LinkedIn profile URL." }, { status: 400 });
    }

    const input = body as AuditFormInput;
    const socials = input.socials ?? ({} as AuditFormInput["socials"]);

    // LinkedIn is researched by AZA in the background (see the header
    // comment), so the app does not call Bright Data for it here and
    // the audit returns fast. YouTube and the other socials run in
    // parallel, the YouTube API and public-web fetches are fast, and
    // their Bright Data fallbacks poll briefly (2 polls) so the audit
    // stays fast.
    const [youtube, instagram, facebook, x, tiktok] = await Promise.all([
      socials.youtube?.status === "link" && socials.youtube.url.trim()
        ? fetchYouTubeRank(socials.youtube.url)
        : Promise.resolve(null as YouTubeRank | null),
      socials.instagram?.status === "link" && socials.instagram.url.trim()
        ? fetchSocialProfile("instagram", socials.instagram.url)
        : Promise.resolve(null as PublicSocialFetch | null),
      socials.facebook?.status === "link" && socials.facebook.url.trim()
        ? fetchPublicSocialProfile("facebook", socials.facebook.url)
        : Promise.resolve(null as PublicSocialFetch | null),
      socials.x?.status === "link" && socials.x.url.trim()
        ? fetchSocialProfile("x", socials.x.url)
        : Promise.resolve(null as PublicSocialFetch | null),
      socials.tiktok?.status === "link" && socials.tiktok.url.trim()
        ? fetchPublicSocialProfile("tiktok", socials.tiktok.url)
        : Promise.resolve(null as PublicSocialFetch | null),
    ]);

    // No live LinkedIn profile here, AZA researches it after the
    // audit is saved and emails the full report.
    const profile = null;
    const socialFetch: Partial<Record<SocialKey, PublicSocialFetch>> = {};
    if (instagram) socialFetch.instagram = instagram;
    if (facebook) socialFetch.facebook = facebook;
    if (x) socialFetch.x = x;
    if (tiktok) socialFetch.tiktok = tiktok;

    const result = runAudit(input, profile, { youtube, socialFetch });

    // Save to Google Sheet, best effort, do not fail the audit if it fails.
    let savedToSheet = false;
    try {
      const saved = await appendToSheet(input, result);
      savedToSheet = saved.ok;
      if (!saved.ok) console.warn("[audit] sheet save skipped:", saved.reason);
    } catch (e) {
      console.warn("[audit] sheet save error:", e);
    }

    return NextResponse.json({
      result,
      profileFetched: false,
      needsScreenshot: false,
      savedToSheet,
    });
  } catch (err) {
    console.error("[audit] failed:", err);
    return NextResponse.json({ error: "Audit failed. Please try again." }, { status: 500 });
  }
}
