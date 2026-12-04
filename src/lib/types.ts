import { SOCIAL_PLATFORMS, type SocialKey } from "@/config";

/**
 * Per-social status, recorded exactly like this in Google Sheets:
 *  "link", coach pasted a link, we audit it
 *  "not_using", coach clicked "Not using this for work": the box locks /
 *                 disappears, it is NOT counted as a missing gap, but it is
 *                 noted as an unused-channel opportunity
 *  "dont_have", coach clicked "Don't have": counted as missing
 */
export type SocialStatus = "link" | "not_using" | "dont_have";

export type SocialAnswer = {
  status: SocialStatus;
  url: string;
  /** Rough ranges the coach taps on the social step (never exact numbers). */
  followersRange?: string;
  /** Rough range for typical likes (Instagram / Facebook / X) or views (TikTok / YouTube) per post. */
  avgViewsRange?: string;
  /** YouTube only, watch hours in the last 12 months, for Partner Programme eligibility. */
  watchHours?: number;
  /** Monetisation methods the coach tapped on that platform's step. */
  moneyMethods?: string[];
  /** How much the coach has made from this profile. Asked on
   * LinkedIn only: followers and monetisation methods are discovered
   * from the live profile read, but revenue is private and cannot be
   * discovered, so the app asks it instead. */
  revenueRange?: string;
};

export type AuditFormInput = {
  name: string;
  email: string;
  linkedinUrl: string;
  /** Socials the coach picked on Step 2, in the order they picked them.
   * Only these get a link page. Unpicked socials are "not_using". */
  pickedSocials: SocialKey[];
  socials: Record<SocialKey, SocialAnswer>;
  websiteUrl: string;
  websiteStatus: "link" | "dont-have";
  leadMagnets: string; // free-text / URLs, one per line
  leadMagnetsStatus: "link" | "dont-have";
  funnels: string;
  funnelsStatus: "link" | "dont-have";
  /** Quick checks, the 4 questions from the Quick checks step.
   * null = "Not sure" / unanswered, and unanswered checks never drag
   * a percentage down. Matches the preview's 4 checks. */
  checks: {
    foundOnGoogle: boolean | null;
    hasTestimonials: boolean | null;
    bookingInTwoTaps: boolean | null;
    emailsListMonthly: boolean | null;
  };
  screenshotUploaded?: boolean;
  screenshotPath?: string;
};

export type LinkedInProfile = {
  name?: string;
  headline?: string;
  about?: string;
  currentRole?: string;
  company?: string;
  location?: string;
  experience?: Array<{ title?: string; company?: string; description?: string }>;
  education?: Array<{ school?: string; degree?: string }>;
  skills?: string[];
  profileUrl: string;
  raw?: unknown;
};

export type Gap = {
  id: string;
  title: string;
  stage: string;
  whereClientsFallOff: string;
  whatTheyNeed: string;
  whatTheyGain: string;
  priority: "high" | "medium" | "low";
  area: "profile" | "website" | "funnel" | "social";
};

export type StageScore = {
  stage: string;
  label: string;
  score: number; // 0-100
  status: "good" | "warning" | "critical";
  summary: string;
};

export type YouTubeRank = {
  fetched: boolean;
  source: "youtube-api" | "public-web" | "brightdata" | "unavailable";
  channelTitle?: string;
  channelId?: string;
  subscriberCount?: number;
  viewCount?: number;
  videoCount?: number;
  /** Average views per video, total views / video count, when both are known. */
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
  score: number;
  rankLabel: string;
  note: string;
};

export type PublicSocialFetch = {
  fetched: boolean;
  source: "brightdata" | "public-web" | "unavailable";
  displayName?: string;
  bio?: string;
  followers?: number;
  /** Views & engagement, from Bright Data where available, else the
   * public web page, else undefined (never invented). */
  following?: number;
  postsCount?: number;
  totalViews?: number;
  totalLikes?: number;
  avgLikesPerPost?: number;
  avgCommentsPerPost?: number;
  avgViewsPerVideo?: number;
  reelsCount?: number;
  engagementRate?: number; // percent, e.g. 2.4 = 2.4%
  postsPerMonth?: number;
  lastPostDaysAgo?: number;
  note: string;
};

/** Views & engagement for one platform, in plain numbers for the results page. */
export type PlatformViews = {
  platform: string;
  label: string;
  fetched: boolean;
  source: "brightdata" | "public-web" | "youtube-api" | "answers-only" | "unavailable";
  /** Rough ranges the coach gave on the social step, shown as "you told us", never as exact numbers. */
  followersRange?: string;
  avgViewsRange?: string;
  /** YouTube only, watch hours in the last 12 months, as the coach entered them. */
  watchHours?: number;
  followers?: number;
  following?: number;
  postsCount?: number;
  totalViews?: number;
  avgViewsPerVideo?: number;
  avgLikesPerPost?: number;
  avgCommentsPerPost?: number;
  totalLikes?: number;
  engagementRate?: number;
  postsPerMonth?: number;
  lastPostDaysAgo?: number;
  reelsCount?: number;
  note: string;
};

export type PlatformMonetisation = {
  platform: string;
  hasAny: boolean;
  methodsFound: string[];
  methodsMissing: string[];
  topGap: string;
  confidence: "live" | "answers-only" | "not-seen";
  note: string;
};

/**
 * Three online-visibility percentages, each 0-100. Inputs are listed
 * in audit.ts next to each calculation, no hidden weighting.
 */
export type VisibilityScores = {
  foundOnline: number;
  convertsAudience: number;
  foundByNew: number;
  foundOnlineNote: string;
  convertsAudienceNote: string;
  foundByNewNote: string;
};

export type AuditResult = {
  score: number;
  visibility: VisibilityScores;
  stageScores: StageScore[];
  gaps: Gap[];
  profileChecks: { label: string; passed: boolean | null; note: string }[];
  websiteChecks: { label: string; passed: boolean | null; note: string }[];
  profileFetched: boolean;
  profile: LinkedInProfile | null;
  needsScreenshot: boolean;
  summary: string;
  /** YouTube rank (Daniel's video selling point), null if no YouTube link. */
  youtube?: YouTubeRank | null;
  youtubeChecks?: { label: string; passed: boolean | null; note: string }[];
  /** TikTok / Facebook public reads, no login, no screenshot. */
  socialFetch?: Partial<Record<SocialKey, PublicSocialFetch>>;
  /** Socials marked "Not using this for work", NOT gaps, but noted here. */
  unusedOpportunities?: string[];
  /** Views & engagement per platform (Bright Data, else public web, else answers only). */
  platformViews?: PlatformViews[];
  /** Monetisation check per platform, how they make money (or don't). */
  monetisation?: PlatformMonetisation[];
};

export function emptySocials(): Record<SocialKey, SocialAnswer> {
  const out = {} as Record<SocialKey, SocialAnswer>;
  for (const p of SOCIAL_PLATFORMS) out[p.key] = { status: "dont_have", url: "", moneyMethods: [] };
  return out;
}

export function emptyForm(): AuditFormInput {
  return {
    name: "",
    email: "",
    linkedinUrl: "",
    pickedSocials: [],
    socials: emptySocials(),
    websiteUrl: "",
    websiteStatus: "link",
    leadMagnets: "",
    leadMagnetsStatus: "link",
    funnels: "",
    funnelsStatus: "link",
    checks: {
      foundOnGoogle: null,
      hasTestimonials: null,
      bookingInTwoTaps: null,
      emailsListMonthly: null,
    },
    screenshotUploaded: false,
  };
}
