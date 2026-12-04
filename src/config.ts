/**
 * Leak Finder, single place for Daniel's details.
 *
 * EDIT THIS FILE ONLY to change the app name, Daniel's contact links,
 * or brand colours. Nothing else in the app hardcodes these values.
 */

export const APP_NAME = "Leak Finder";
/** Real logo, Daniel's own emblem, in public/leak-finder-logo.png. Never generate a fake one. */
export const LOGO_SRC = "/leak-finder-logo.png";
export const LOGO_TAGLINE = "FIND LEAKS. SAVE MORE.";
/** Hero headline from Daniel's own landing page design, 2026-12-03. Replaces the 2027 headline. */
export const APP_TAGLINE = "Your Business Is Losing Revenue. Find Out Where.";
export const APP_DESCRIPTION =
  "LeakFinder uncovers the gaps in your customer journey, sales process, and follow-up systems so you can stop losing opportunities and make more of the traffic you already have.";
export const APP_WELCOME =
  "Built for executive coaches and service businesses that want to scale";

export const EXPERT = {
  name: "Momodu Daniel",
  shortName: "Daniel",
  role: "Client Acquisition Expert for Executive Coaches",
  WEBSITE: "https://danielfemi.com",
  LINKEDIN_URL: "https://www.linkedin.com/in/momodu-daniel-40298b326/",
  EMAIL: "danielisagod001@gmail.com",
  CALENDLY_URL: "https://calendly.com/danielisagod/30min",
  // Optional, leave empty ("") to hide WhatsApp.
  WHATSAPP_NUMBER: "",
};

export const BRAND = {
  // Green, white, black, with a bit of gold where needed.
  // The hero is mostly clean white; gold is a small accent only.
  green: "#0e7a3d",
  greenDark: "#0a5c2e",
  greenDeep: "#062e1a",
  black: "#0a0a0a",
  white: "#ffffff",
  gold: "#d4a017",
  goldLight: "#e9c15a",
};

export const SOCIAL_PLATFORMS = [
  {
    key: "linkedin",
    label: "LinkedIn",
    hint: "Your main profile, executive clients find you here first",
    howToGetLink:
      "Open your LinkedIn profile, tap Share, then Copy link, paste it here. Make sure your profile is public so we can read it.",
    whatWeCheck: [
      "Live profile via Bright Data, headline, About, experience and proof",
      "Does your headline say who you help and what changes?",
      "Is there a booking link in your bio?",
    ],
  },
  {
    key: "instagram",
    label: "Instagram",
    hint: "Reels, stories and DMs",
    howToGetLink:
      "Go to your profile, tap Share profile, then Copy link, paste it here.",
    whatWeCheck: [
      "Is your bio clear about who you help?",
      "Is there a booking / link-in-bio link?",
      "Do you post Reels regularly?",
    ],
  },
  {
    key: "facebook",
    label: "Facebook",
    hint: "Groups, page and Messenger, opens freely on the web",
    howToGetLink:
      "Open your Page, tap the three dots, then Copy link, paste it here.",
    whatWeCheck: [
      "Public page / profile, read on the open web, no login needed",
      "Is your offer and booking link visible?",
      "Are you active in groups or on your page?",
    ],
  },
  {
    key: "x",
    label: "X (Twitter)",
    hint: "Posts and DMs",
    howToGetLink:
      "Open your profile, tap the three dots, then Copy link to profile, paste it here.",
    whatWeCheck: [
      "Is your bio clear about who you help?",
      "Is there a booking link in your bio?",
      "Do you post regularly?",
    ],
  },
  {
    key: "tiktok",
    label: "TikTok",
    hint: "Short video, opens freely on the web",
    howToGetLink:
      "Open your profile, tap Share profile, then Copy link, paste it here.",
    whatWeCheck: [
      "Public profile, read on the open web, no login needed",
      "Is your bio clear and is there a booking link?",
      "Are you posting short videos consistently?",
    ],
  },
  {
    key: "youtube",
    label: "YouTube",
    hint: "Long video and trust, we check your rank",
    howToGetLink:
      "Open your channel, tap Share, then Copy link, or paste your @handle, like @yourname.",
    whatWeCheck: [
      "Your rank: subscribers, total views, video count, last upload",
      "Are your videos recent, organised in playlists, and SEO-titled?",
      "Is there a booking / call link in your channel description?",
    ],
  },
] as const;

export type SocialKey = (typeof SOCIAL_PLATFORMS)[number]["key"];

/** Monetisation methods the coach taps on each social step. */
export const MONEY_METHODS = [
  "Booking link",
  "Lead magnet",
  "Email capture / funnel",
  "Paid offer / course / membership",
  "Shop / product",
  "Link-in-bio that leads to an offer",
  "Affiliate / sponsor",
] as const;

/** Extra monetisation methods that only make sense on YouTube. */
export const YOUTUBE_MONEY_EXTRA = ["Channel memberships", "Super Thanks / Super Chat"] as const;

/** Rough ranges, so a coach can answer in seconds on a phone. Never treated as exact numbers. */
export const FOLLOWER_RANGES = [
  "Under 500",
  "500-1,000",
  "1,000-5,000",
  "5,000-10,000",
  "10,000-50,000",
  "Over 50,000",
] as const;

export const VIEW_RANGES = [
  "Under 100",
  "100-500",
  "500-1,000",
  "1,000-5,000",
  "5,000-10,000",
  "Over 10,000",
] as const;

/** Rough revenue ranges for "how much have you made from this
 * profile". Asked on LinkedIn only, because followers and
 * monetisation methods are discovered from the live profile read,
 * but revenue is private and cannot be discovered. Never treated
 * as exact numbers. */
export const REVENUE_RANGES = [
  "Nothing yet",
  "Under $1,000",
  "$1,000 - $5,000",
  "$5,000 - $10,000",
  "$10,000 - $50,000",
  "Over $50,000",
] as const;
