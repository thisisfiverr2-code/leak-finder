import { NextResponse } from "next/server";
import { fetchLinkedInProfile } from "@/lib/brightdata";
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
 * 2. Try Bright Data for the live LinkedIn profile (primary).
 *    In parallel: YouTube rank (YouTube Data API v3, else Bright Data)
 *    and Instagram / Facebook / X / TikTok reads, FREE FIRST:
 *    TikTok / Facebook / X from the public web, Bright Data only as
 *    a fallback; Instagram via Bright Data primary (free web is
 *    limited). No login, no screenshot for those. Secondary platforms
 *    poll briefly so the audit stays inside Vercel's 60s limit.
 * 3. Run the rule-based audit (works even with no profile data).
 * 4. Save to Google Sheet (best-effort, never blocks the result).
 * Returns: { result, profileFetched, needsScreenshot, savedToSheet }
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

    // LinkedIn first (it polls Bright Data, up to ~45s). YouTube and
    // the other socials run in parallel, the YouTube API and
    // public-web fetches are fast, and their Bright Data fallbacks
    // poll briefly (2 polls) so the audit stays inside Vercel's 60s limit.
    const [bright, youtube, instagram, facebook, x, tiktok] = await Promise.all([
      linkedinLocked || !input.linkedinUrl
        ? Promise.resolve({ ok: false as const, error: "unavailable" as const })
        : fetchLinkedInProfile(input.linkedinUrl),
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

    const profile = bright.ok ? bright.profile : null;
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
      profileFetched: result.profileFetched,
      needsScreenshot: result.needsScreenshot,
      savedToSheet,
    });
  } catch (err) {
    console.error("[audit] failed:", err);
    return NextResponse.json({ error: "Audit failed. Please try again." }, { status: 500 });
  }
}
