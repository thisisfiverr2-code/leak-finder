/**
 * Bright Data, LinkedIn profile lookup (and Instagram primary).
 *
 * DANIEL'S RULE, FREE FIRST: Bright Data is primary ONLY where free
 * viewing is poor, LinkedIn (main) and Instagram. Platforms that can
 * be viewed very well for free must NOT use Bright Data as primary:
 * YouTube (free YouTube Data API, then public web), TikTok and
 * Facebook (direct public web, no login), X (free public web first).
 * For those, Bright Data is only a fallback if the free read fails,
 * and only when a dataset ID is set for that platform. See
 * src/lib/socials.ts and src/lib/youtube.ts for the free-first order.
 *
 * Professional URL-only flow: the coach pastes a LinkedIn URL, we ask
 * Bright Data for the public profile, and we analyse what comes back.
 * No LinkedIn login is needed from the coach or from Daniel.
 *
 * Pricing (checked Dec 2026): Bright Data offers 5,000 free records /
 * month, then $1.50 per 1,000 records pay-as-you-go on their LinkedIn
 * Scraper API. Prices change, check brightdata.com before committing.
 *
 * IMPORTANT, dataset ID: the LinkedIn Profile Scraper API dataset
 * ID is gd_l1viktl72bvl7bjuj0, the same ID shown for the "LinkedIn
 * people profiles" dataset in the Marketplace. The difference is
 * how it is used, not the ID: live lookup here triggers it through
 * the Scraper API (POST /datasets/v3/trigger), billed per
 * successful record against the 5,000 free credits. Never use the
 * Marketplace "Proceed to purchase" flow for this dataset, that is
 * the bulk buy with a $250 minimum order. Do NOT buy it.
 *
 * How it works here:
 *  1. Trigger a dataset collection for the LinkedIn profile URL
 *     (POST /datasets/v3/trigger?dataset_id=...&include_errors=true)
 *  2. Poll the snapshot until it is ready, then fetch the rows.
 *
 * If BRIGHTDATA_API_KEY or BRIGHTDATA_DATASET_ID is not set, or the
 * profile is private / blocked / returns no rows, we return
 * { error: 'unavailable' }, the caller must then show the elegant
 * screenshot fallback, NOT crash. Never put an API key in this file.
 */

import type { LinkedInProfile } from "./types";

const API_BASE =
  process.env.BRIGHTDATA_API_BASE || "https://api.brightdata.com";

export type BrightDataResult =
  | { ok: true; profile: LinkedInProfile }
  | { ok: false; error: "unavailable" | "not-configured"; detail?: string };

function normalise(raw: Record<string, unknown>, profileUrl: string): LinkedInProfile {
  const get = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string) : undefined);
  const arr = (k: string) =>
    Array.isArray(raw[k]) ? (raw[k] as Array<Record<string, unknown>>) : [];

  const experience = arr("experience").map((e) => ({
    title: typeof e.title === "string" ? e.title : undefined,
    company: typeof e.company === "string" ? e.company : undefined,
    description: typeof e.description === "string" ? e.description : undefined,
  }));
  const education = arr("education").map((e) => ({
    school: typeof e.school === "string" ? e.school : undefined,
    degree: typeof e.degree === "string" ? e.degree : undefined,
  }));
  const skills = Array.isArray(raw.skills)
    ? (raw.skills as unknown[]).filter((s): s is string => typeof s === "string")
    : [];

  return {
    name: get("name") || get("full_name"),
    headline: get("headline") || get("position"),
    about: get("about") || get("summary"),
    currentRole: get("current_position") || get("position"),
    company: get("current_company") || get("company"),
    location: get("location"),
    experience,
    education,
    skills,
    profileUrl,
    raw,
  };
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 20000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/**
 * Generic Bright Data dataset fetch, reused by LinkedIn, YouTube and
 * the public TikTok / Facebook lookups. Triggers a collection for the
 * given URLs, then polls the snapshot. `maxPolls` keeps the wait short
 * for secondary platforms so the audit stays inside Vercel's 60s limit
 * when several lookups run together. Returns null on any failure,  * callers must fall back gracefully, never crash.
 */
export async function fetchBrightDataRows(
  datasetId: string,
  items: Array<Record<string, unknown>>,
  maxPolls = 9
): Promise<Array<Record<string, unknown>> | null> {
  const apiKey = process.env.BRIGHTDATA_API_KEY;
  if (!apiKey || !datasetId) return null;
  try {
    const trigger = await fetchWithTimeout(
      `${API_BASE}/datasets/v3/trigger?dataset_id=${encodeURIComponent(datasetId)}&include_errors=true`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(items),
      },
      20000
    );
    if (!trigger.ok) return null;
    const triggerJson = (await trigger.json().catch(() => null)) as { snapshot_id?: string } | null;
    const snapshotId = triggerJson?.snapshot_id;
    if (!snapshotId) return null;
    for (let i = 0; i < maxPolls; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const snap = await fetchWithTimeout(
        `${API_BASE}/datasets/v3/snapshot/${encodeURIComponent(snapshotId)}?format=json`,
        { headers: { Authorization: `Bearer ${apiKey}` } },
        20000
      );
      if (!snap.ok) continue;
      const rows = (await snap.json().catch(() => null)) as unknown;
      if (Array.isArray(rows) && rows.length > 0) {
        return rows as Array<Record<string, unknown>>;
      }
    }
    return null;
  } catch (err) {
    console.error("[brightdata] dataset fetch failed:", err);
    return null;
  }
}

export async function fetchLinkedInProfile(
  linkedinUrl: string
): Promise<BrightDataResult> {
  const apiKey = process.env.BRIGHTDATA_API_KEY;
  const datasetId = process.env.BRIGHTDATA_DATASET_ID;

  if (!apiKey || !datasetId) {
    return { ok: false, error: "not-configured", detail: "BRIGHTDATA_API_KEY or BRIGHTDATA_DATASET_ID is not set." };
  }

  const cleanUrl = linkedinUrl.trim();
  if (!/^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(cleanUrl) && !cleanUrl.includes("linkedin.com/in/")) {
    return { ok: false, error: "unavailable", detail: "That does not look like a LinkedIn profile URL." };
  }

  try {
    // Poll up to ~45s, Vercel Hobby functions time out at 60s, so
    // keep this well inside that.
    const rows = await fetchBrightDataRows(datasetId, [{ url: cleanUrl }], 9);
    if (!rows || rows.length === 0) {
      return { ok: false, error: "unavailable", detail: "Bright Data timed out waiting for the profile." };
    }
    const first = rows[0];
    // Bright Data returns an error row when a profile is private/blocked.
    if (first.error || first.status === "error") {
      return { ok: false, error: "unavailable", detail: "Bright Data could not read this profile (private or blocked)." };
    }
    // A usable row must have at least a name or headline.
    if (!first.name && !first.full_name && !first.headline && !first.about) {
      return { ok: false, error: "unavailable", detail: "Bright Data returned no usable profile data." };
    }
    return { ok: true, profile: normalise(first, cleanUrl) };
  } catch (err) {
    console.error("[brightdata] fetch failed:", err);
    return { ok: false, error: "unavailable", detail: "Could not reach Bright Data." };
  }
}
