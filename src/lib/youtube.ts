/**
 * YouTube rank check, Daniel makes AI videos and manages YouTube
 * videos / video editing, so this is a selling point for Leak Finder.
 *
 * DANIEL'S RULE, FREE FIRST: platforms that can be viewed very well
 * for free must NOT use Bright Data. Priority order here:
 *  1. YouTube Data API v3 (YOUTUBE_API_KEY), official, free quota
 *     (10,000 units/day; a channel lookup is ~1-3 units). Returns
 *     subscriberCount, viewCount, videoCount, description, last upload.
 *  2. Direct public-web fetch of the channel page, free, no login.
 *     Returns title, description and subscriber count where the page
 *     shows them; total views / last upload are often not on the
 *     public page, so those stay undefined rather than guessed.
 *  3. Bright Data YouTube dataset (BRIGHTDATA_API_KEY +
 *     BRIGHTDATA_YOUTUBE_DATASET_ID), ONLY as a last fallback, and
 *     only if that env var is set. It is an optional fallback, never
 *     a required or primary env var.
 *  4. Form answers only, mark rank as "could not be read automatically".
 *
 * The `source` field records exactly how the rank was read
 * ("youtube-api" | "public-web" | "brightdata" | "unavailable"), and
 * the results page shows it, so Daniel can see no paid credits were
 * wasted on a platform that is free to view.
 *
 * Never puts a key in code. Never asks for a login or a screenshot
 * for YouTube, the fallback is form answers only.
 */

import { fetchBrightDataRows } from "./brightdata";
import { checkYouTubeMonetisation } from "./monetisation";

function avgViews(viewCount?: number, videoCount?: number): number | undefined {
  if (!viewCount || !videoCount || videoCount <= 0) return undefined;
  return Math.round(viewCount / videoCount);
}

export type YouTubeRank = {
  fetched: boolean;
  source: "youtube-api" | "public-web" | "brightdata" | "unavailable";
  channelTitle?: string;
  channelId?: string;
  subscriberCount?: number;
  viewCount?: number;
  videoCount?: number;
  /** Average views per video, total views / video count. */
  avgViewsPerVideo?: number;
  lastUploadDate?: string;
  daysSinceLastUpload?: number;
  hasPlaylists?: boolean;
  hasBookingLink?: boolean;
  hasChannelLinks?: boolean;
  recentVideoTitles?: string[];
  description?: string;
  /** YouTube monetisation proxy, see src/lib/monetisation.ts. */
  yppEligibleProxy?: boolean;
  youtubeMonetisationFound?: string[];
  youtubeMonetisationMissing?: string[];
  score: number; // 0-100, only meaningful when fetched
  rankLabel: string;
  note: string;
};

function toNum(v: unknown): number | undefined {
  if (typeof v === "number") return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v);
  return undefined;
}

function daysSince(dateStr?: string): number | undefined {
  if (!dateStr) return undefined;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return undefined;
  return Math.max(0, Math.floor((Date.now() - d) / 86_400_000));
}

function rankLabelFor(score: number): string {
  if (score >= 70) return "Strong, visible and consistent";
  if (score >= 40) return "Growing, leaking views and trust";
  return "Quiet, hard for clients to find or trust";
}

function scoreRank(r: {
  subscriberCount?: number;
  viewCount?: number;
  videoCount?: number;
  daysSinceLastUpload?: number;
  hasPlaylists?: boolean;
  hasBookingLink?: boolean;
}): { score: number; label: string } {
  let score = 0;
  if ((r.videoCount ?? 0) >= 20) score += 25;
  else if ((r.videoCount ?? 0) >= 5) score += 15;
  else if ((r.videoCount ?? 0) >= 1) score += 5;

  if ((r.subscriberCount ?? 0) >= 1000) score += 25;
  else if ((r.subscriberCount ?? 0) >= 100) score += 15;
  else if ((r.subscriberCount ?? 0) >= 1) score += 5;

  if (r.daysSinceLastUpload === undefined) score += 5;
  else if (r.daysSinceLastUpload <= 14) score += 25;
  else if (r.daysSinceLastUpload <= 30) score += 15;
  else if (r.daysSinceLastUpload <= 90) score += 5;

  if (r.hasPlaylists) score += 10;
  if (r.hasBookingLink) score += 15;
  return { score: Math.min(100, score), label: rankLabelFor(Math.min(100, score)) };
}

export function parseYouTubeChannelInput(url: string): {
  handle?: string;
  channelId?: string;
  username?: string;
  searchTerm?: string;
} {
  const u = url.trim();
  const handle = u.match(/youtube\.com\/@([^/?#]+)/i)?.[1];
  if (handle) return { handle: decodeURIComponent(handle) };
  const channelId = u.match(/youtube\.com\/channel\/([A-Za-z0-9_-]+)/i)?.[1];
  if (channelId) return { channelId };
  const user = u.match(/youtube\.com\/(?:c|user)\/([^/?#]+)/i)?.[1];
  if (user) return { username: decodeURIComponent(user) };
  // Bare handle / channel name pasted without a URL.
  if (/^@?[\w.-]{2,}$/.test(u) && !u.includes(" ")) {
    return { handle: u.replace(/^@/, "") };
  }
  return { searchTerm: u };
}

async function fetchWithTimeout(url: string, ms = 15000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function fetchViaYouTubeApi(channelUrl: string): Promise<YouTubeRank | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return null;
  try {
    const parsed = parseYouTubeChannelInput(channelUrl);
    const base = "https://www.googleapis.com/youtube/v3";
    let channelId = parsed.channelId;

    if (!channelId && parsed.handle) {
      const res = await fetchWithTimeout(
        `${base}/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent("@" + parsed.handle)}&key=${apiKey}`
      );
      if (res.ok) {
        const json = (await res.json()) as { items?: Array<{ id?: string }> };
        channelId = json.items?.[0]?.id;
      }
    }
    if (!channelId && parsed.searchTerm) {
      const res = await fetchWithTimeout(
        `${base}/search?part=snippet&type=channel&maxResults=1&q=${encodeURIComponent(parsed.searchTerm)}&key=${apiKey}`
      );
      if (res.ok) {
        const json = (await res.json()) as { items?: Array<{ id?: { channelId?: string } }> };
        channelId = json.items?.[0]?.id?.channelId;
      }
    }
    if (!channelId && parsed.username) {
      // Legacy usernames: try forUsername, then search as a fallback.
      const res = await fetchWithTimeout(
        `${base}/channels?part=snippet,statistics,contentDetails&forUsername=${encodeURIComponent(parsed.username)}&key=${apiKey}`
      );
      if (res.ok) {
        const json = (await res.json()) as { items?: Array<{ id?: string }> };
        channelId = json.items?.[0]?.id;
      }
    }
    if (!channelId) return null;

    const chRes = await fetchWithTimeout(
      `${base}/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(channelId)}&key=${apiKey}`
    );
    if (!chRes.ok) return null;
    const chJson = (await chRes.json()) as {
      items?: Array<{
        snippet?: { title?: string; description?: string };
        statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
        contentDetails?: { relatedPlaylists?: { uploads?: string } };
      }>;
    };
    const item = chJson.items?.[0];
    if (!item) return null;

    const description = item.snippet?.description ?? "";
    const hasBookingLink = /calendly|cal\.com|book|call|discovery|schedule/i.test(description);
    const uploadsPlaylist = item.contentDetails?.relatedPlaylists?.uploads;

    let lastUploadDate: string | undefined;
    let recentVideoTitles: string[] = [];
    let hasPlaylists = false;
    if (uploadsPlaylist) {
      const plRes = await fetchWithTimeout(
        `${base}/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploadsPlaylist)}&maxResults=5&key=${apiKey}`
      );
      if (plRes.ok) {
        const plJson = (await plRes.json()) as {
          items?: Array<{ snippet?: { title?: string; publishedAt?: string } }>;
        };
        recentVideoTitles = (plJson.items ?? [])
          .map((i) => i.snippet?.title)
          .filter((t): t is string => Boolean(t));
        lastUploadDate = plJson.items?.[0]?.snippet?.publishedAt;
      }
      // Playlists beyond uploads: a channel with any video at all can
      // organise them; check via playlists.list (cheap, 1 unit).
      const listsRes = await fetchWithTimeout(
        `${base}/playlists?part=id&channelId=${encodeURIComponent(channelId)}&maxResults=5&key=${apiKey}`
      );
      if (listsRes.ok) {
        const listsJson = (await listsRes.json()) as { pageInfo?: { totalResults?: number } };
        hasPlaylists = (listsJson.pageInfo?.totalResults ?? 0) > 1;
      }
    }

    const rank = scoreRank({
      subscriberCount: toNum(item.statistics?.subscriberCount),
      viewCount: toNum(item.statistics?.viewCount),
      videoCount: toNum(item.statistics?.videoCount),
      daysSinceLastUpload: daysSince(lastUploadDate),
      hasPlaylists,
      hasBookingLink,
    });
    const ytMoney = checkYouTubeMonetisation({
      subscriberCount: toNum(item.statistics?.subscriberCount),
      viewCount: toNum(item.statistics?.viewCount),
      description,
      recentVideoTitles,
      hasBookingLink,
    });
    return {
      fetched: true,
      source: "youtube-api",
      channelTitle: item.snippet?.title,
      channelId,
      subscriberCount: toNum(item.statistics?.subscriberCount),
      viewCount: toNum(item.statistics?.viewCount),
      videoCount: toNum(item.statistics?.videoCount),
      avgViewsPerVideo: avgViews(toNum(item.statistics?.viewCount), toNum(item.statistics?.videoCount)),
      lastUploadDate,
      daysSinceLastUpload: daysSince(lastUploadDate),
      hasPlaylists,
      hasBookingLink,
      hasChannelLinks: description.length > 0,
      recentVideoTitles,
      description,
      yppEligibleProxy: ytMoney.yppEligibleProxy,
      youtubeMonetisationFound: ytMoney.methodsFound,
      youtubeMonetisationMissing: ytMoney.methodsMissing,
      score: rank.score,
      rankLabel: rank.label,
      note: `Read live from the YouTube Data API. ${ytMoney.note}`,
    };
  } catch (err) {
    console.error("[youtube] YouTube API fetch failed:", err);
    return null;
  }
}

/**
 * Free public-web read of a YouTube channel page, no key, no login.
 * YouTube channel pages are heavy JavaScript, so the public page
 * usually only gives us the title, description and subscriber count.
 * Total views, video count and last upload are often not on the page,
 * so those stay undefined rather than guessed. Returns null when the
 * page gives us nothing usable (login wall / private / not found).
 */
async function fetchViaPublicWeb(channelUrl: string): Promise<YouTubeRank | null> {
  try {
    const res = await fetchWithTimeout(channelUrl, 12000);
    if (!res.ok) return null;
    const html = await res.text();
    if (/log in|sign in to confirm/i.test(html.slice(0, 5000))) return null;
    const title =
      html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] ||
      html.match(/<title>([^<]+)<\/title>/i)?.[1];
    const description = html.match(/<meta property="og:description" content="([^"]+)"/i)?.[1];
    const subsMatch =
      html.match(/"subscriberCountText":\s*\{\s*"simpleText":\s*"([\d.,]+)\s*[KkMm]?\s*subscribers"/i)?.[1] ||
      html.match(/([\d.,]+)\s*[KkMm]?\s*subscribers/i)?.[1];
    const subscriberCount = subsMatch ? toNum(subsMatch) : undefined;
    const hasBookingLink = description ? /calendly|cal\.com|book|call|discovery|schedule/i.test(description) : false;
    if (!title && subscriberCount === undefined && !description) return null;
    const rank = scoreRank({ subscriberCount, hasBookingLink });
    const ytMoney = checkYouTubeMonetisation({
      subscriberCount,
      description,
      hasBookingLink,
    });
    return {
      fetched: true,
      source: "public-web",
      channelTitle: title ? title.replace(/\s*-\s*YouTube\s*$/i, "").trim() : undefined,
      subscriberCount,
      avgViewsPerVideo: undefined,
      hasBookingLink,
      hasChannelLinks: Boolean(description && description.length > 0),
      description,
      yppEligibleProxy: ytMoney.yppEligibleProxy,
      youtubeMonetisationFound: ytMoney.methodsFound,
      youtubeMonetisationMissing: ytMoney.methodsMissing,
      score: rank.score,
      rankLabel: rank.label,
      note: "Read from the public YouTube page on the open web, free, no paid credits used. Total views and last upload are not shown on a public page.",
    };
  } catch (err) {
    console.error("[youtube] public-web fetch failed:", err);
    return null;
  }
}

async function fetchViaBrightData(channelUrl: string): Promise<YouTubeRank | null> {
  const datasetId = process.env.BRIGHTDATA_YOUTUBE_DATASET_ID;
  if (!process.env.BRIGHTDATA_API_KEY || !datasetId) return null;
  try {
    const rows = await fetchBrightDataRows(datasetId, [{ url: channelUrl }], 3);
    if (!rows || rows.length === 0) return null;
    const r = rows[0] as Record<string, unknown>;
    if (r.error || r.status === "error") return null;
    const subscriberCount = toNum(r.subscriber_count ?? r.subscribers);
    const viewCount = toNum(r.view_count ?? r.views ?? r.total_views);
    const videoCount = toNum(r.video_count ?? r.videos);
    const lastUploadDate =
      typeof r.last_video_date === "string"
        ? r.last_video_date
        : typeof r.latest_video_published_at === "string"
          ? r.latest_video_published_at
          : undefined;
    const description =
      typeof r.description === "string" ? r.description : typeof r.about === "string" ? r.about : "";
    const rank = scoreRank({
      subscriberCount,
      viewCount,
      videoCount,
      daysSinceLastUpload: daysSince(lastUploadDate),
      hasPlaylists: Array.isArray(r.playlists) ? (r.playlists as unknown[]).length > 0 : undefined,
      hasBookingLink: /calendly|cal\.com|book|call|discovery|schedule/i.test(description),
    });
    const recentTitles: string[] | undefined = Array.isArray(r.videos)
      ? (r.videos as Array<Record<string, unknown>>)
          .map((v) => (typeof v.title === "string" ? v.title : undefined))
          .filter((t): t is string => Boolean(t))
          .slice(0, 5)
      : undefined;
    const ytMoney = checkYouTubeMonetisation({
      subscriberCount,
      viewCount,
      description,
      recentVideoTitles: recentTitles,
      hasBookingLink: /calendly|cal\.com|book|call|discovery|schedule/i.test(description),
    });
    return {
      fetched: true,
      source: "brightdata",
      channelTitle: typeof r.channel_name === "string" ? r.channel_name : typeof r.title === "string" ? r.title : undefined,
      subscriberCount,
      viewCount,
      videoCount,
      avgViewsPerVideo: avgViews(viewCount, videoCount),
      lastUploadDate,
      daysSinceLastUpload: daysSince(lastUploadDate),
      hasPlaylists: Array.isArray(r.playlists) ? (r.playlists as unknown[]).length > 0 : undefined,
      hasBookingLink: /calendly|cal\.com|book|call|discovery|schedule/i.test(description),
      hasChannelLinks: description.length > 0,
      recentVideoTitles: recentTitles,
      description,
      yppEligibleProxy: ytMoney.yppEligibleProxy,
      youtubeMonetisationFound: ytMoney.methodsFound,
      youtubeMonetisationMissing: ytMoney.methodsMissing,
      score: rank.score,
      rankLabel: rank.label,
      note: `Read via Bright Data as a last fallback, the free YouTube API and public web could not read this channel, so paid credits were used here. ${ytMoney.note}`,
    };
  } catch (err) {
    console.error("[youtube] Bright Data fetch failed:", err);
    return null;
  }
}

export async function fetchYouTubeRank(channelUrl: string): Promise<YouTubeRank> {
  if (!channelUrl || !channelUrl.trim()) {
    return {
      fetched: false,
      source: "unavailable",
      score: 0,
      rankLabel: "No channel given",
      note: "No YouTube link was provided.",
    };
  }
  // Free first: YouTube Data API, then public web, Bright Data last.
  const viaApi = await fetchViaYouTubeApi(channelUrl);
  if (viaApi) return viaApi;
  const viaWeb = await fetchViaPublicWeb(channelUrl);
  if (viaWeb) return viaWeb;
  const viaBright = await fetchViaBrightData(channelUrl);
  if (viaBright) return viaBright;
  return {
    fetched: false,
    source: "unavailable",
    score: 0,
    rankLabel: "Could not be read automatically",
    note: "We could not read this YouTube channel automatically (no YOUTUBE_API_KEY, public page gave nothing usable, no Bright Data YouTube fallback set, or the channel is private). This part of the audit uses your answers only.",
  };
}
