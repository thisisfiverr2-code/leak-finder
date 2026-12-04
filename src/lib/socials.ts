/**
 * Public social profiles, views, engagement and monetisation signals
 * for every platform, not just TikTok / Facebook.
 *
 * DANIEL'S RULE, FREE FIRST: platforms that can be viewed very well
 * for free must NOT use Bright Data. Paid credits are only spent
 * where free viewing is poor. Order per platform:
 *  - TikTok: direct public web fetch first, no login. Bright Data
 *    TikTok dataset ONLY as a fallback if the public fetch fails/blocked.
 *  - Facebook: direct public Page fetch first, no login. Bright Data
 *    Facebook dataset ONLY as a fallback if the public fetch fails/blocked.
 *  - X: free public web first. Bright Data X dataset ONLY as a
 *    fallback if the public fetch is blocked.
 *  - Instagram: Bright Data primary (free web is limited/blocked).
 *    Public web only as a fallback.
 *  - LinkedIn: Bright Data primary (free is very poor here), handled
 *    in brightdata.ts, not here.
 *  - YouTube: free YouTube Data API v3 first, then public web.
 *    Bright Data YouTube dataset ONLY as a last fallback, handled in
 *    youtube.ts, not here.
 *
 * Bright Data vs free web, see README "Bright Data vs free web":
 *  - Bright Data Social Media Scraper API: 94 scrapers across
 *    Facebook, Instagram, TikTok, X, LinkedIn and YouTube, returning
 *    posts, profiles, comments, followers, hashtags and engagement
 *    metrics. $1.50 per 1,000 records pay-as-you-go, 5,000 free
 *    records/month.
 *  - Free public web: TikTok and Facebook public pages open freely,
 *    YouTube via the free YouTube Data API v3 (10,000 units/day).
 *    LinkedIn public is limited when logged out, and Instagram
 *    public is limited (login walls are common).
 *  - Bright Data itself has limits: no Instagram hashtag/keyword
 *    search, no Instagram stories, and no follower lists on any
 *    platform. So views / followers / averages come from the profile
 *    row + recent posts, never from a follower list.
 *
 * Priority, per platform (free-first):
 *  1. TikTok / Facebook / X: public web first, Bright Data fallback.
 *  1. Instagram: Bright Data first, public web fallback.
 *  2. Form answers only, mark as "could not be read automatically".
 *
 * The `source` field on every result records exactly how it was read
 * ("brightdata" | "public-web" | "unavailable"), and the results page
 * shows that source per platform, so Daniel can see no paid credits
 * were wasted on free-viewable platforms.
 *
 * No login, no OAuth, no screenshot as the main flow for any of
 * these. Screenshot fallback is ONLY for LinkedIn when Bright Data
 * fails. Never invent a number: every views/engagement field is
 * undefined when the source did not return it.
 */

import { fetchBrightDataRows } from "./brightdata";
import type { PublicSocialFetch } from "./types";

export type SocialPlatform = "linkedin" | "instagram" | "facebook" | "x" | "tiktok" | "youtube";

const DATASET_ENV: Partial<Record<SocialPlatform, string>> = {
  instagram: "BRIGHTDATA_INSTAGRAM_DATASET_ID",
  facebook: "BRIGHTDATA_FACEBOOK_DATASET_ID",
  x: "BRIGHTDATA_X_DATASET_ID",
  tiktok: "BRIGHTDATA_TIKTOK_DATASET_ID",
  youtube: "BRIGHTDATA_YOUTUBE_DATASET_ID",
  // LinkedIn uses BRIGHTDATA_DATASET_ID via src/lib/brightdata.ts.
  // The Scraper API dataset ID is gd_l1viktl72bvl7bjuj0, the same ID
  // as the Marketplace "LinkedIn people profiles" dataset. That is
  // correct here: live lookup triggers it through the Scraper API,
  // billed per record against the free credits. Never use the
  // Marketplace "Proceed to purchase" flow, that is the $250 minimum
  // bulk buy.
};

function toNum(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/[,\s]/g, "");
    if (/^\d+(\.\d+)?[kKmM]?$/.test(cleaned)) {
      const mult = /[kK]$/.test(cleaned) ? 1_000 : /[mM]$/.test(cleaned) ? 1_000_000 : 1;
      const n = parseFloat(cleaned);
      return Number.isNaN(n) ? undefined : Math.round(n * mult);
    }
    if (/^\d+$/.test(cleaned)) return Number(cleaned);
  }
  return undefined;
}

/** First defined number across a list of possible Bright Data field names. */
function pickNum(r: Record<string, unknown>, ...keys: string[]): number | undefined {
  for (const k of keys) {
    const n = toNum(r[k]);
    if (n !== undefined) return n;
  }
  return undefined;
}

function pickStr(r: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const k of keys) {
    if (typeof r[k] === "string" && (r[k] as string).trim()) return r[k] as string;
  }
  return undefined;
}

function daysSince(dateStr?: string): number | undefined {
  if (!dateStr) return undefined;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return undefined;
  return Math.max(0, Math.floor((Date.now() - d) / 86_400_000));
}

type PostStats = {
  likes: number[];
  comments: number[];
  views: number[];
  dates: string[];
};

function postsFromRow(r: Record<string, unknown>): PostStats {
  const out: PostStats = { likes: [], comments: [], views: [], dates: [] };
  const arr = (["posts", "recent_posts", "videos", "recent_videos", "tweets"] as const)
    .map((k) => r[k])
    .find((v): v is Array<Record<string, unknown>> => Array.isArray(v));
  if (!arr) return out;
  for (const p of arr.slice(0, 20)) {
    const like = pickNum(p, "like_count", "likes", "likes_count", "favourites_count", "favorite_count");
    const comment = pickNum(p, "comment_count", "comments", "comments_count", "replies_count");
    const view = pickNum(p, "view_count", "views", "views_count", "play_count", "impressions");
    const date = pickStr(p, "published_at", "created_at", "date", "timestamp");
    if (like !== undefined) out.likes.push(like);
    if (comment !== undefined) out.comments.push(comment);
    if (view !== undefined) out.views.push(view);
    if (date) out.dates.push(date);
  }
  return out;
}

function avg(nums: number[]): number | undefined {
  if (nums.length === 0) return undefined;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

/** Normalise one Bright Data row into views/engagement fields. */
function normaliseRow(platform: SocialPlatform, r: Record<string, unknown>): PublicSocialFetch {
  const posts = postsFromRow(r);
  const followers = pickNum(
    r,
    "followers",
    "follower_count",
    "followers_count",
    "fans",
    "subscribers",
    "subscriber_count"
  );
  const totalViews = pickNum(r, "total_views", "views", "view_count", "total_video_views");
  const totalLikes = pickNum(r, "total_likes", "likes", "like_count", "total_likes_count");
  const postsCount = pickNum(
    r,
    "posts_count",
    "post_count",
    "media_count",
    "video_count",
    "videos_count",
    "total_posts",
    "tweets_count",
    "statuses_count"
  );
  const avgLikesPerPost = avg(posts.likes) ?? pickNum(r, "avg_likes", "average_likes");
  const avgCommentsPerPost = avg(posts.comments) ?? pickNum(r, "avg_comments", "average_comments");
  const avgViewsPerVideo =
    avg(posts.views) ??
    (totalViews !== undefined && postsCount ? Math.round(totalViews / postsCount) : undefined);
  const reelsCount = pickNum(r, "reels_count", "reel_count");
  const engagementRate =
    followers && followers > 0 && (avgLikesPerPost !== undefined || avgCommentsPerPost !== undefined)
      ? Math.round((((avgLikesPerPost ?? 0) + (avgCommentsPerPost ?? 0)) / followers) * 1000) / 10
      : undefined;
  const lastDate = posts.dates
    .map((d) => new Date(d).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => b - a)[0];
  const lastPostDaysAgo = lastDate ? Math.max(0, Math.floor((Date.now() - lastDate) / 86_400_000)) : undefined;
  const postsPerMonth =
    posts.dates.length > 0
      ? posts.dates.filter((d) => {
          const days = daysSince(d);
          return days !== undefined && days <= 30;
        }).length
      : undefined;

  const displayName = pickStr(r, "name", "full_name", "username", "title", "page_name");
  const bio = pickStr(r, "bio", "description", "about", "summary");
  const fetched = Boolean(displayName || followers !== undefined || bio);

  return {
    fetched,
    source: "brightdata",
    displayName,
    bio,
    followers,
    following: pickNum(r, "following", "following_count", "follows_count"),
    postsCount,
    totalViews,
    totalLikes,
    avgLikesPerPost,
    avgCommentsPerPost,
    avgViewsPerVideo,
    reelsCount,
    engagementRate,
    postsPerMonth,
    lastPostDaysAgo,
    note: "Read from the public profile via Bright Data, posts, followers and engagement where the platform returns them.",
  };
}

async function fetchViaBrightData(
  platform: SocialPlatform,
  url: string
): Promise<PublicSocialFetch | null> {
  const envKey = DATASET_ENV[platform];
  const datasetId = envKey ? process.env[envKey] : undefined;
  // LinkedIn is fetched by src/lib/brightdata.ts, not here.
  if (platform === "linkedin") return null;
  if (!process.env.BRIGHTDATA_API_KEY || !datasetId) return null;
  try {
    const rows = await fetchBrightDataRows(datasetId, [{ url }], 2);
    if (!rows || rows.length === 0) return null;
    const r = rows[0] as Record<string, unknown>;
    if (r.error || r.status === "error") return null;
    const out = normaliseRow(platform, r);
    if (!out.fetched) return null;
    // Free-first platforms only reach Bright Data when the free public
    // web failed, say so, so Daniel can see paid credits were spent
    // only as a fallback. Instagram uses Bright Data as primary.
    if (platform === "tiktok" || platform === "facebook" || platform === "x") {
      out.note =
        "Read via Bright Data as a fallback, the free public web could not read this profile, so paid credits were used here.";
    }
    return out;
  } catch (err) {
    console.error(`[socials] Bright Data ${platform} fetch failed:`, err);
    return null;
  }
}

async function fetchViaPublicWeb(
  platform: SocialPlatform,
  url: string
): Promise<PublicSocialFetch | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    let res: Response;
    try {
      res = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
    } finally {
      clearTimeout(t);
    }
    if (!res.ok) return null;
    const html = await res.text();
    // A login wall / "log in to continue" page is not a real profile read.
    // Instagram and LinkedIn public pages are often walled like this;
    // TikTok and Facebook public pages usually open freely.
    if (/log in to continue|login required|please log in/i.test(html.slice(0, 5000))) return null;
    const title =
      html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] ||
      html.match(/<title>([^<]+)<\/title>/i)?.[1];
    const bio =
      html.match(/<meta property="og:description" content="([^"]+)"/i)?.[1] ||
      html.match(/<meta name="description" content="([^"]+)"/i)?.[1];
    if (!title && !bio) return null;
    // Follower / post hints embedded in the page text, e.g. "12.3K Followers".
    const followerMatch = html.match(/([\d.,]+)\s*[KkMm]?\s*Followers/i)?.[1];
    const followingMatch = html.match(/([\d.,]+)\s*[KkMm]?\s*Following/i)?.[1];
    const postsMatch = html.match(/([\d.,]+)\s*[KkMm]?\s*(Posts|Videos)/i)?.[1];
    return {
      fetched: true,
      source: "public-web",
      displayName: title ? title.replace(/\s*\|.*$/, "").trim() : undefined,
      bio: bio?.trim(),
      followers: followerMatch ? toNum(followerMatch) : undefined,
      following: followingMatch ? toNum(followingMatch) : undefined,
      postsCount: postsMatch ? toNum(postsMatch) : undefined,
      note: `Read from the public ${platform} page on the open web, no login needed. Views and per-post engagement are not shown on a public page, so those come from Bright Data when it is set up.`,
    };
  } catch (err) {
    console.error(`[socials] public-web ${platform} fetch failed:`, err);
    return null;
  }
}

/**
 * Fetch one social profile, FREE FIRST (Daniel's rule).
 *  - TikTok / Facebook / X: public web first (free, no login);
 *    Bright Data ONLY as a fallback if the public fetch fails/blocked.
 *  - Instagram: Bright Data first (free web is limited/blocked);
 *    public web only as a fallback.
 * Then "unavailable", the caller falls back to form answers only.
 * Never requires a login. YouTube is handled in youtube.ts; LinkedIn
 * in brightdata.ts, this function returns "unavailable" for those
 * two so callers do not double-fetch them.
 * The returned `source` records exactly how it was read, so the
 * results page can show Daniel that no paid credits were spent on
 * free-viewable platforms.
 */
export async function fetchSocialProfile(
  platform: SocialPlatform,
  url: string
): Promise<PublicSocialFetch> {
  if (!url || !url.trim()) {
    return { fetched: false, source: "unavailable", note: `No ${platform} link was provided.` };
  }
  if (platform === "linkedin" || platform === "youtube") {
    return {
      fetched: false,
      source: "unavailable",
      note: `${platform} is fetched by its own module (brightdata.ts / youtube.ts), not here.`,
    };
  }
  // Free-first platforms: public web first, Bright Data only on failure.
  if (platform === "tiktok" || platform === "facebook" || platform === "x") {
    const viaWeb = await fetchViaPublicWeb(platform, url);
    if (viaWeb?.fetched) return viaWeb;
    const viaBright = await fetchViaBrightData(platform, url);
    if (viaBright?.fetched) return viaBright;
  } else {
    // Instagram: Bright Data primary, free web is limited/blocked.
    const viaBright = await fetchViaBrightData(platform, url);
    if (viaBright?.fetched) return viaBright;
    const viaWeb = await fetchViaPublicWeb(platform, url);
    if (viaWeb?.fetched) return viaWeb;
  }
  return {
    fetched: false,
    source: "unavailable",
    note: `We could not read this ${platform} profile automatically. This part of the audit uses your answers only, no screenshot is needed for ${platform}.`,
  };
}

/** Backwards-compatible name used by the audit route for TikTok / Facebook. */
export async function fetchPublicSocialProfile(
  platform: "tiktok" | "facebook",
  url: string
): Promise<PublicSocialFetch> {
  return fetchSocialProfile(platform, url);
}
