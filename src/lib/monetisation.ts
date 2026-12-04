/**
 * Monetisation check, does this coach have ANY way to make money
 * from the audience on this platform, and what is missing?
 *
 * Checked case-insensitively in the bio / About / description / links /
 * featured / posts text we actually have (Bright Data row, public-web
 * page, or the coach's own lead-magnet / funnel answers). We never
 * invent a method: a method is only "found" when its signal words
 * appear in that text, or when the coach's form answers prove it
 * (a lead magnet they pasted, a funnel they pasted, a booking link
 * they said is in their bio).
 *
 * Bright Data vs free web, see README "Bright Data vs free web":
 * Bright Data returns the profile + recent posts, so its text is the
 * richest source. The free public-web fetch only sees the page title /
 * meta description, so it finds fewer methods, a method not found
 * there is "not seen", not "proven absent", and the results page says
 * so. No login is ever required.
 */

export type MonetisationMethod =
  | "Booking link"
  | "Lead magnet"
  | "Email capture / funnel"
  | "Paid offer / course / membership"
  | "Shop / product"
  | "Link-in-bio that leads to an offer"
  | "Affiliate / sponsor";

export type PlatformMonetisation = {
  platform: string;
  hasAny: boolean;
  /** Methods we actually found evidence for. */
  methodsFound: MonetisationMethod[];
  /** Methods we found no evidence for. */
  methodsMissing: MonetisationMethod[];
  /** The single most valuable missing method, in plain English. */
  topGap: string;
  /** How confident we are: "live" when the text came from a fetched
   * profile/posts, "answers-only" when it is only the coach's form
   * answers, "not-seen" when we could not read the profile at all. */
  confidence: "live" | "answers-only" | "not-seen";
  note: string;
  /** How much the coach has made from this profile, when they told
   * us (LinkedIn only). Recorded so the revenue is visible in the
   * Sheet and the results, not just in the form answers. */
  revenueRange?: string;
};

type Signal = { method: MonetisationMethod; patterns: RegExp[] };

const SIGNALS: Signal[] = [
  {
    method: "Booking link",
    patterns: [
      /calendly/i,
      /cal\.com/i,
      /acuity/i,
      /book a (free )?call/i,
      /book your (free )?call/i,
      /schedule a call/i,
      /discovery call/i,
      /book a discovery/i,
    ],
  },
  {
    method: "Lead magnet",
    patterns: [
      /lead magnet/i,
      /freebie/i,
      /free (pdf|guide|checklist|webinar|masterclass|ebook|e-book|audit|training|workshop|challenge)/i,
      /download (my )?free/i,
      /free (starter|blueprint|toolkit|template)/i,
    ],
  },
  {
    method: "Email capture / funnel",
    patterns: [
      /newsletter/i,
      /email list/i,
      /join my (email )?list/i,
      /join the (email )?list/i,
      /subscribe/i,
      /get .* by email/i,
      /funnel/i,
    ],
  },
  {
    method: "Paid offer / course / membership",
    patterns: [
      /\bcourse\b/i,
      /coaching (program|programme)/i,
      /\bmembership\b/i,
      /\bmastermind\b/i,
      /join (my|the|our) (program|programme|membership|academy|coaching)/i,
      /\benrol(l)?\b/i,
      /\$\s?\d/,
      /£\s?\d/,
      /€\s?\d/,
      /buy now/i,
      /get access/i,
      /1:1 coaching/i,
      /group coaching/i,
    ],
  },
  {
    method: "Shop / product",
    patterns: [
      /\bshop\b/i,
      /gumroad/i,
      /stan\.store/i,
      /stan store/i,
      /tiktok shop/i,
      /instagram shop/i,
      /facebook shop/i,
      /\bstore\b/i,
    ],
  },
  {
    method: "Link-in-bio that leads to an offer",
    patterns: [/linktr\.ee/i, /linktree/i, /beacons\.ai/i, /stan\.store/i, /bio\.site/i, /linkinbio/i, /allmylinks/i],
  },
  {
    method: "Affiliate / sponsor",
    patterns: [
      /affiliate/i,
      /sponsored/i,
      /\bsponsor\b/i,
      /use my code/i,
      /discount code/i,
      /my code:/i,
    ],
  },
];

const ALL_METHODS: MonetisationMethod[] = SIGNALS.map((s) => s.method);

/**
 * A "link-in-bio that leads to an offer" only counts when the bio
 * tool is there AND something to buy/book/get is there too. A
 * Linktree that is just more social links is not monetisation.
 */
export function checkMonetisation(
  platform: string,
  text: string,
  extra?: {
    hasLeadMagnet?: boolean;
    hasFunnel?: boolean;
    hasBookingLink?: boolean | null;
    hasEmailCapture?: boolean | null;
    /** Methods the coach tapped on that platform's step, they told us they have them. */
    answerMethods?: MonetisationMethod[];
    /** True when the text came from a fetched profile/posts. */
    liveText?: boolean;
    /** True when we could not read the profile at all. */
    notRead?: boolean;
  }
): PlatformMonetisation {
  const blob = text || "";
  const found = new Set<MonetisationMethod>();
  for (const signal of SIGNALS) {
    if (signal.patterns.some((re) => re.test(blob))) found.add(signal.method);
  }
  for (const m of extra?.answerMethods ?? []) {
    if (ALL_METHODS.includes(m)) found.add(m);
  }
  // Form answers prove a method even when the fetched text does not
  // mention it, the coach told us they have it.
  if (extra?.hasLeadMagnet) found.add("Lead magnet");
  if (extra?.hasFunnel || extra?.hasEmailCapture) found.add("Email capture / funnel");
  if (extra?.hasBookingLink) found.add("Booking link");

  // Link-in-bio only counts as monetisation if it leads somewhere
  // that makes money. Otherwise drop it and note it below.
  let linkInBioIsJustSocials = false;
  if (found.has("Link-in-bio that leads to an offer")) {
    const leadsToMoney =
      found.has("Booking link") ||
      found.has("Lead magnet") ||
      found.has("Paid offer / course / membership") ||
      found.has("Shop / product");
    if (!leadsToMoney) {
      found.delete("Link-in-bio that leads to an offer");
      linkInBioIsJustSocials = true;
    }
  }

  const methodsFound = ALL_METHODS.filter((m) => found.has(m));
  const methodsMissing = ALL_METHODS.filter((m) => !found.has(m));
  const hasAny = methodsFound.length > 0;

  const confidence: PlatformMonetisation["confidence"] = extra?.notRead
    ? "not-seen"
    : extra?.liveText
      ? "live"
      : "answers-only";

  const topGap = !hasAny
    ? "No way to make money from this audience yet, add one booking link and one free lead magnet first."
    : methodsMissing.includes("Booking link")
      ? "No booking link, add one so warm followers can book in 30 seconds instead of DM-ing and waiting."
      : methodsMissing.includes("Lead magnet")
        ? "No lead magnet, add one free, useful thing so strangers become leads you can follow up with."
        : methodsMissing.includes("Paid offer / course / membership")
          ? "No paid offer visible, say clearly what people can buy, what it costs, and how to start."
          : "Add one more way to pay you, a course, membership or shop, so the audience is not only free attention.";

  const noteParts: string[] = [];
  if (confidence === "not-seen") {
    noteParts.push("We could not read this profile automatically, so this is based on your answers only.");
  } else if (confidence === "answers-only") {
    noteParts.push("Based on your answers, we did not see the live profile text for this one.");
  }
  if (linkInBioIsJustSocials) {
    noteParts.push("Your link-in-bio is there, but it only leads to more social links, it does not lead to a booking, offer or freebie.");
  }
  if (hasAny && methodsFound.length < 3) {
    noteParts.push("You have a way to earn from this audience, but only one or two, one more would make it much harder for a warm follower to leave without paying you.");
  }

  return {
    platform,
    hasAny,
    methodsFound,
    methodsMissing,
    topGap,
    confidence,
    note: noteParts.join(" ") || "Checked from your bio, links and posts.",
  };
}

/**
 * YouTube monetisation proxy. YouTube does not tell us directly
 * whether a channel is in the Partner Programme, so we use the public
 * eligibility proxy (1,000 subscribers) plus what the description
 * actually shows: memberships / Super Thanks words, affiliate links,
 * and sponsored-video words in recent titles.
 */
export function checkYouTubeMonetisation(
  opts: {
    subscriberCount?: number;
    viewCount?: number;
    description?: string;
    recentVideoTitles?: string[];
    hasBookingLink?: boolean;
    hasLeadMagnet?: boolean;
    /** Watch hours in the last 12 months, as the coach entered them on the YouTube step. */
    watchHours?: number;
    /** Monetisation methods the coach tapped on the YouTube step. */
    answerMethods?: string[];
  } = {}
): { yppEligibleProxy: boolean; methodsFound: string[]; methodsMissing: string[]; note: string } {
  const desc = opts.description ?? "";
  const titles = (opts.recentVideoTitles ?? []).join(" ");
  const blob = `${desc} ${titles}`;
  const found: string[] = [];
  const missing: string[] = [];

  // Partner Programme: 1,000 subscribers AND 4,000 watch hours.
  // Watch hours are not public, so when the coach gives them we can
  // check for real; when they do not, we fall back to the subscriber
  // proxy and say so honestly instead of inventing hours.
  const subs = opts.subscriberCount ?? 0;
  const hours = opts.watchHours;
  const yppEligibleProxy = hours === undefined ? subs >= 1000 : subs >= 1000 && hours >= 4000;
  if (yppEligibleProxy) {
    found.push("YouTube Partner Programme (eligible, 1,000+ subs and 4,000+ watch hours)");
  } else if (hours === undefined) {
    missing.push("YouTube Partner Programme (needs 1,000 subs + 4,000 watch hours, hours not given, so checked on subscribers only)");
  } else {
    const needSubs = subs < 1000 ? `${(1000 - subs).toLocaleString()} more subscribers` : "";
    const needHours = hours < 4000 ? `${(4000 - hours).toLocaleString()} more watch hours` : "";
    missing.push(`YouTube Partner Programme (needs ${[needSubs, needHours].filter(Boolean).join(" and ")})`);
  }

  if (/join this channel|channel membership|members-only/i.test(blob) || (opts.answerMethods ?? []).includes("Channel memberships")) found.push("Channel memberships");
  else missing.push("Channel memberships");
  if (/super thanks|super chat/i.test(blob) || (opts.answerMethods ?? []).includes("Super Thanks / Super Chat")) found.push("Super Thanks / Super Chat");
  else missing.push("Super Thanks / Super Chat");
  if (/affiliate|sponsored|sponsor|discount code|use my code/i.test(blob) || (opts.answerMethods ?? []).includes("Affiliate / sponsor")) found.push("Affiliate / sponsored links");
  else missing.push("Affiliate / sponsored links");
  if (opts.hasBookingLink || (opts.answerMethods ?? []).includes("Booking link")) found.push("Booking link in description");
  else missing.push("Booking link in description");
  if (opts.hasLeadMagnet || (opts.answerMethods ?? []).includes("Lead magnet")) found.push("Lead magnet linked from videos");
  else missing.push("Lead magnet linked from videos");
  // Methods the coach tapped that the description scan does not cover.
  for (const m of opts.answerMethods ?? []) {
    if (m === "Paid offer / course / membership" && !found.includes(m)) found.push(m);
    if (m === "Shop / product" && !found.includes(m)) found.push(m);
    if (m === "Email capture / funnel" && !found.includes("Email capture in description")) found.push("Email capture in description");
    if (m === "Link-in-bio that leads to an offer" && !found.includes(m)) found.push(m);
  }
  for (const m of found) {
    const i = missing.indexOf(m);
    if (i >= 0) missing.splice(i, 1);
  }

  const note =
    hours === undefined
      ? yppEligibleProxy
        ? "Over 1,000 subscribers, so this channel is at the Partner Programme subscriber threshold, watch hours are the other half, and YouTube does not publish those, so add your hours on the YouTube step for a full check."
        : "Under 1,000 subscribers, so this channel is not yet at the Partner Programme subscriber threshold, growing views and subscribers is the monetisation step here."
      : yppEligibleProxy
        ? "1,000+ subscribers and 4,000+ watch hours in the last 12 months, this channel meets the Partner Programme thresholds."
        : `Not yet at the Partner Programme thresholds, ${subs < 1000 ? `${(1000 - subs).toLocaleString()} more subscribers` : ""}${subs < 1000 && hours < 4000 ? " and " : ""}${hours < 4000 ? `${(4000 - hours).toLocaleString()} more watch hours` : ""} needed.`;

  return { yppEligibleProxy, methodsFound: [...new Set(found)], methodsMissing: [...new Set(missing)], note };
}
