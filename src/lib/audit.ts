/**
 * Audit engine, rule-based, no LLM required.
 *
 * Takes the LinkedIn profile (if Bright Data could fetch it) plus the
 * coach's form answers, and returns a 0-100 score, a score per funnel
 * stage, and a plain-English list of gaps: where clients fall off,
 * what the coach needs, and what they stand to gain when it is fixed.
 *
 * It must work even when Bright Data returns no data, then the score
 * is based on the form answers only and the profile is marked as
 * "could not be read automatically". It never promises a guaranteed
 * number of clients.
 */

import type { SocialKey } from "@/config";
import type {
  AuditFormInput,
  AuditResult,
  Gap,
  LinkedInProfile,
  PlatformMonetisation,
  PlatformViews,
  PublicSocialFetch,
  StageScore,
  YouTubeRank,
} from "./types";
import { checkMonetisation, checkYouTubeMonetisation, type MonetisationMethod } from "./monetisation";

const PLATFORM_LABELS: Record<SocialKey, string> = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X (Twitter)",
  tiktok: "TikTok",
  youtube: "YouTube",
};

const STAGES = [
  { stage: "discover", label: "Discover" },
  { stage: "follow", label: "Follow" },
  { stage: "capture", label: "Capture" },
  { stage: "nurture", label: "Nurture" },
  { stage: "book", label: "Book" },
  { stage: "buy", label: "Buy" },
] as const;

function statusFor(score: number): "good" | "warning" | "critical" {
  if (score >= 70) return "good";
  if (score >= 40) return "warning";
  return "critical";
}

function hasText(v?: string) {
  return Boolean(v && v.trim().length > 3);
}

function headlineIsClear(headline?: string) {
  if (!headline) return false;
  const h = headline.toLowerCase();
  // A clear coaching headline says who they help and what changes.
  return (
    h.includes("coach") &&
    (h.includes("help") || h.includes("executive") || h.includes("leader") || h.includes("founder") || h.includes("ceo"))
  );
}

export function runAudit(
  input: AuditFormInput,
  profile: LinkedInProfile | null,
  extra?: { youtube?: YouTubeRank | null; socialFetch?: Partial<Record<SocialKey, PublicSocialFetch>> }
): AuditResult {
  const profileFetched = Boolean(profile);
  const gaps: Gap[] = [];
  const profileChecks: AuditResult["profileChecks"] = [];
  const websiteChecks: AuditResult["websiteChecks"] = [];
  const youtubeChecks: AuditResult["youtubeChecks"] = [];
  const youtube = extra?.youtube ?? null;
  const socialFetch = extra?.socialFetch ?? {};

  // "Not using this for work" is NOT a gap, it is an unused-channel
  // opportunity, noted separately so the coach is not penalised for a
  // channel they deliberately do not use for work.
  const unusedOpportunities: string[] = [];
  (Object.keys(input.socials) as SocialKey[]).forEach((k) => {
    if (input.socials[k].status === "not_using") {
      const label = k === "x" ? "X (Twitter)" : k.charAt(0).toUpperCase() + k.slice(1);
      unusedOpportunities.push(
        `${label}: marked "Not using this for work", not counted as a leak, but a channel your competitors may be using to reach clients you never see.`
      );
    }
  });

  const c = input.checks;
  const socials = input.socials;
  // LinkedIn was actually provided (picked + a URL pasted). Only then
  // does a failed Bright Data read mean "we need a screenshot". A coach
  // who said "Don't have" or "Not using this" has no LinkedIn to
  // screenshot, so they must never be asked for one.
  const linkedinProvided =
    socials.linkedin?.status === "link" && Boolean(input.linkedinUrl?.trim());
  const activeSocials = (Object.keys(socials) as Array<keyof typeof socials>).filter(
    (k) => socials[k].status === "link" && socials[k].url.trim()
  );
  const hasWebsite = input.websiteStatus === "link" && input.websiteUrl.trim().length > 0;
  const hasLeadMagnet = input.leadMagnetsStatus === "link" && input.leadMagnets.trim().length > 0;
  const hasFunnel = input.funnelsStatus === "link" && input.funnels.trim().length > 0;

  // --- LinkedIn profile checks (only when we actually fetched it) ---
  const headline = profile?.headline;
  const about = profile?.about;
  const hasExperience = Boolean(profile?.experience && profile.experience.length > 0);

  if (profileFetched) {
    profileChecks.push({
      label: "Headline says who you help and what changes",
      passed: headlineIsClear(headline),
      note: headline ? `Your headline reads: "${headline}"` : "No headline found.",
    });
    profileChecks.push({
      label: "About section has a clear offer and next step",
      passed: hasText(about) && /book|call|dm|message|free|discovery/i.test(about || ""),
      note: hasText(about) ? "About section found." : "No About section found, visitors leave without knowing what to do next.",
    });
    profileChecks.push({
      label: "Experience / proof is visible",
      passed: hasExperience,
      note: hasExperience ? `${profile?.experience?.length} role(s) listed.` : "No experience listed, hard for an executive to trust you quickly.",
    });
  } else {
    profileChecks.push({
      label: "LinkedIn profile could be read automatically",
      passed: false,
      note: input.screenshotUploaded
        ? "We could not read your profile automatically, so this audit used your screenshot and your answers."
        : "We could not read your profile automatically. This audit is based on your answers, upload a screenshot on the fallback step for a fuller check.",
    });
  }

  // Quick checks, the 4 questions from the Quick checks step, each a
  // form answer, checked either way. null = "Not sure" / unanswered.
  profileChecks.push({
    label: "Found on Google",
    passed: c.foundOnGoogle === true,
    note:
      c.foundOnGoogle === true
        ? "Shows up when people Google you."
        : c.foundOnGoogle === false
          ? "Not found on Google, people searching for help like yours never reach you."
          : "Not answered.",
  });
  profileChecks.push({
    label: "Can a visitor book in two taps?",
    passed: c.bookingInTwoTaps === true,
    note:
      c.bookingInTwoTaps === true
        ? "Booking is two taps away."
        : c.bookingInTwoTaps === false
          ? "Booking takes more than two taps, a warm visitor has to hunt for a way to book."
          : "Not answered.",
  });
  profileChecks.push({
    label: "Testimonials / proof visible",
    passed: c.hasTestimonials === true,
    note: c.hasTestimonials === true ? "Proof visible." : "No testimonials visible, executives buy proof, not promises.",
  });

  // --- Website checks ---
  websiteChecks.push({
    label: "You have a website",
    passed: hasWebsite,
    note: hasWebsite ? input.websiteUrl : "No website, you have nowhere to send warm LinkedIn traffic.",
  });
  websiteChecks.push({
    label: "You email your list every month",
    passed: c.emailsListMonthly === true,
    note:
      c.emailsListMonthly === true
        ? "Emailing your list monthly."
        : c.emailsListMonthly === false
          ? "Not emailing your list, leads you already have go cold."
          : "Not answered.",
  });

  // --- TikTok / Facebook: public profiles, read on the open web ---
  (["tiktok", "facebook"] as const).forEach((k) => {
    const s = input.socials[k];
    const fetched = socialFetch[k];
    const label = k === "tiktok" ? "TikTok" : "Facebook";
    if (s.status === "link" && s.url.trim()) {
      profileChecks.push({
        label: `${label} public profile could be read (no login)`,
        passed: fetched?.fetched ?? null,
        note: fetched?.fetched
          ? `${label} profile found${fetched.displayName ? `: ${fetched.displayName}` : ""}${fetched.followers ? `, ${fetched.followers.toLocaleString()} followers` : ""}.`
          : fetched
            ? fetched.note
            : "Not read yet, this part of the audit uses your answers.",
      });
    }
  });

  // --- YouTube rank checks (Daniel's video selling point) ---
  const yt = input.socials.youtube;
  if (yt.status === "not_using") {
    youtubeChecks.push({
      label: "YouTube channel",
      passed: null,
      note: "Marked “Not using this for work”, not counted as a leak. See the unused-channel note below.",
    });
  } else if (yt.status === "dont_have") {
    youtubeChecks.push({
      label: "You have a YouTube channel",
      passed: false,
      note: "No YouTube channel, no long-form video trust, and no second search engine working for you.",
    });
  } else if (youtube?.fetched) {
    youtubeChecks.push({
      label: "YouTube rank",
      passed: youtube.score >= 40,
      note: `${youtube.rankLabel}, ${youtube.subscriberCount?.toLocaleString() ?? "?"} subscribers, ${youtube.viewCount?.toLocaleString() ?? "?"} views, ${youtube.videoCount ?? "?"} videos.`,
    });
    youtubeChecks.push({
      label: "Posting recently on YouTube",
      passed: (youtube.daysSinceLastUpload ?? 999) <= 30,
      note:
        youtube.daysSinceLastUpload === undefined
          ? "Last upload date unknown."
          : youtube.daysSinceLastUpload <= 30
            ? `Last video ${youtube.daysSinceLastUpload} day(s) ago.`
            : `Last video ${youtube.daysSinceLastUpload} days ago, the channel looks quiet.`,
    });
    youtubeChecks.push({
      label: "Videos organised in playlists",
      passed: youtube.hasPlaylists ?? null,
      note: youtube.hasPlaylists ? "Playlists found, viewers can binge and stay longer." : "No playlists found, viewers watch one video and leave.",
    });
    youtubeChecks.push({
      label: "Booking / call link in your channel description",
      passed: youtube.hasBookingLink ?? null,
      note: youtube.hasBookingLink ? "Booking link found in your description." : "No booking link in your channel description, viewers have nowhere to book.",
    });
  } else {
    youtubeChecks.push({
      label: "YouTube rank could be read automatically",
      passed: false,
      note:
        youtube?.note ??
        "We could not read this YouTube channel automatically. This part of the audit uses your answers only.",
    });
  }

  // --- Views & engagement per platform + monetisation check ---
  // Views come from Bright Data where available (profile row + recent
  // posts), else the free public-web fetch, else form answers only.
  // Monetisation is checked in the bio / About / description / links /
  // posts text we actually have, plus the coach's lead-magnet, funnel
  // and booking-link answers. Nothing is invented: a number or a
  // method is only shown when its source returned it.
  const platformViews: PlatformViews[] = [];
  const monetisation: PlatformMonetisation[] = [];
  const funnelText = `${input.leadMagnets} ${input.funnels} ${input.websiteUrl}`;
  const commonExtra = {
    hasLeadMagnet,
    hasFunnel,
    // Two-tap booking means a booking link is there and easy to reach;
    // emailing monthly means an email list (and capture) exists.
    hasBookingLink: c.bookingInTwoTaps,
    hasEmailCapture: c.emailsListMonthly,
  };

  // LinkedIn, followers/connections from the Bright Data row, if it
  // returned them; post engagement is not returned for LinkedIn, so
  // those fields stay undefined rather than guessed.
  {
    const raw = (profile?.raw ?? {}) as Record<string, unknown>;
    const liFollowers =
      typeof raw.followers === "number"
        ? raw.followers
        : typeof raw.follower_count === "number"
          ? raw.follower_count
          : typeof raw.connections === "number"
            ? raw.connections
            : undefined;
    const liText = [profile?.headline, profile?.about, profile?.currentRole, profile?.company, ...(profile?.skills ?? [])].filter(Boolean).join(" ");
    if (socials.linkedin.status === "link") {
      platformViews.push({
        platform: "linkedin",
        label: "LinkedIn",
        fetched: profileFetched,
        source: profileFetched ? "brightdata" : "unavailable",
        followers: liFollowers,
        followersRange: socials.linkedin.followersRange,
        avgViewsRange: socials.linkedin.avgViewsRange,
        note: profileFetched
          ? liFollowers !== undefined
            ? `LinkedIn profile read live via Bright Data, ${liFollowers.toLocaleString()} followers/connections. Post engagement is not returned for LinkedIn.`
            : "LinkedIn profile read live via Bright Data. Follower count was not in the returned data."
          : "LinkedIn profile could not be read automatically, views are based on your answers only.",
      });
      // LinkedIn monetisation is discovered from the live profile
      // text, not from form answers: the coach is no longer asked
      // for followers or monetisation methods on the LinkedIn step.
      // Revenue is the one thing the profile cannot show, so the
      // coach is asked for it, and it is recorded here.
      const liRevenue = socials.linkedin.revenueRange;
      const liMonetisation = checkMonetisation("LinkedIn", `${liText} ${funnelText}`, {
        ...commonExtra,
        answerMethods: [],
        liveText: profileFetched,
        notRead: !profileFetched,
      });
      liMonetisation.revenueRange = liRevenue;
      if (liRevenue) {
        if (liRevenue === "Nothing yet") {
          liMonetisation.note += " You have not made anything from your LinkedIn profile yet.";
        } else {
          liMonetisation.note += ` You have made ${liRevenue} from your LinkedIn profile.`;
          if (!liMonetisation.hasAny) {
            // They are earning, even though no method is visible in
            // the profile text, so do not report "no way to make
            // money" when they already are.
            liMonetisation.hasAny = true;
            liMonetisation.topGap =
              "You are earning from LinkedIn, but no booking link, lead magnet or offer is visible in your profile, so new visitors cannot see how to pay you.";
          }
        }
      }
      monetisation.push(liMonetisation);
    } else if (socials.linkedin.status === "dont_have") {
      monetisation.push({
        platform: "LinkedIn",
        hasAny: false,
        methodsFound: [],
        methodsMissing: ["Booking link", "Lead magnet", "Email capture / funnel", "Paid offer / course / membership", "Shop / product", "Link-in-bio that leads to an offer", "Affiliate / sponsor"],
        topGap: "No LinkedIn presence, the channel most executive coaches are found on is missing entirely.",
        confidence: "not-seen",
        note: "You don't have a LinkedIn profile, there is no audience here to monetise yet.",
      });
    }
  }

  // Instagram / Facebook / X / TikTok, from socialFetch (Bright Data
  // first, then public web), plus the coach's funnel answers.
  (["instagram", "facebook", "x", "tiktok"] as const).forEach((k) => {
    const s = socials[k];
    const fetched = socialFetch[k];
    const label = PLATFORM_LABELS[k];
    if (s.status === "not_using") return; // noted separately, not audited
    if (s.status === "dont_have") {
      monetisation.push({
        platform: label,
        hasAny: false,
        methodsFound: [],
        methodsMissing: ["Booking link", "Lead magnet", "Email capture / funnel", "Paid offer / course / membership", "Shop / product", "Link-in-bio that leads to an offer", "Affiliate / sponsor"],
        topGap: `No ${label} presence, no audience here to monetise yet.`,
        confidence: "not-seen",
        note: `You don't have a ${label} account, there is no audience here to monetise yet.`,
      });
      return;
    }
    platformViews.push({
      platform: k,
      label,
      fetched: Boolean(fetched?.fetched),
      source: fetched?.fetched ? fetched.source : "unavailable",
      followers: fetched?.followers,
      followersRange: s.followersRange,
      avgViewsRange: s.avgViewsRange,
      following: fetched?.following,
      postsCount: fetched?.postsCount,
      totalViews: fetched?.totalViews,
      avgViewsPerVideo: fetched?.avgViewsPerVideo,
      avgLikesPerPost: fetched?.avgLikesPerPost,
      avgCommentsPerPost: fetched?.avgCommentsPerPost,
      totalLikes: fetched?.totalLikes,
      engagementRate: fetched?.engagementRate,
      postsPerMonth: fetched?.postsPerMonth,
      lastPostDaysAgo: fetched?.lastPostDaysAgo,
      reelsCount: fetched?.reelsCount,
      note:
        fetched?.fetched
          ? fetched.note
          : `We could not read this ${label} profile automatically, views are based on your answers only.`,
    });
    const text = [fetched?.displayName, fetched?.bio, funnelText].filter(Boolean).join(" ");
    monetisation.push(
      checkMonetisation(label, text, {
        ...commonExtra,
        answerMethods: (s.moneyMethods ?? []) as MonetisationMethod[],
        liveText: Boolean(fetched?.fetched),
        notRead: !fetched?.fetched,
      })
    );
  });

  // YouTube, views from the rank check (YouTube Data API first),
  // monetisation from the YPP proxy + description / titles.
  if (socials.youtube.status === "link") {
    const ytMoney = checkYouTubeMonetisation({
      subscriberCount: youtube?.subscriberCount,
      viewCount: youtube?.viewCount,
      description: youtube?.description,
      recentVideoTitles: youtube?.recentVideoTitles,
      hasBookingLink: youtube?.hasBookingLink,
      hasLeadMagnet,
      watchHours: socials.youtube.watchHours,
      answerMethods: socials.youtube.moneyMethods ?? [],
    });
    platformViews.push({
      platform: "youtube",
      label: "YouTube",
      fetched: Boolean(youtube?.fetched),
      source: youtube?.fetched ? youtube.source : "unavailable",
      followers: youtube?.subscriberCount,
      followersRange: socials.youtube.followersRange,
      avgViewsRange: socials.youtube.avgViewsRange,
      watchHours: socials.youtube.watchHours,
      postsCount: youtube?.videoCount,
      totalViews: youtube?.viewCount,
      avgViewsPerVideo: youtube?.avgViewsPerVideo,
      lastPostDaysAgo: youtube?.daysSinceLastUpload,
      note: youtube?.fetched
        ? `${youtube.rankLabel}, ${youtube.subscriberCount?.toLocaleString() ?? "?"} subscribers, ${youtube.viewCount?.toLocaleString() ?? "?"} total views, ${youtube.avgViewsPerVideo?.toLocaleString() ?? "?"} avg views/video.`
        : "YouTube rank could not be read automatically, views are based on your answers only.",
    });
    monetisation.push({
      platform: "YouTube",
      hasAny: ytMoney.methodsFound.length > 0,
      methodsFound: ytMoney.methodsFound,
      methodsMissing: ytMoney.methodsMissing,
      topGap: ytMoney.yppEligibleProxy
        ? "Channel is at the Partner Programme subscriber threshold, add a booking link and lead magnet to its description so views become calls."
        : "Channel is not monetised yet, grow to 1,000 subscribers, and add a booking link and lead magnet to every description meanwhile.",
      confidence: youtube?.fetched ? "live" : "not-seen",
      note: ytMoney.note,
    });
  } else if (socials.youtube.status === "dont_have") {
    monetisation.push({
      platform: "YouTube",
      hasAny: false,
      methodsFound: [],
      methodsMissing: ["Booking link", "Lead magnet", "Email capture / funnel", "Paid offer / course / membership", "Shop / product", "Link-in-bio that leads to an offer", "Affiliate / sponsor"],
      topGap: "No YouTube channel, no video audience to monetise yet.",
      confidence: "not-seen",
      note: "You don't have a YouTube channel, there is no audience here to monetise yet.",
    });
  }

  // No monetisation at all on a live channel = a high-priority gap.
  for (const m of monetisation) {
    const key = m.platform.toLowerCase().replace(/[^a-z]/g, "");
    const status = (Object.keys(socials) as SocialKey[]).find((k) => k === key || PLATFORM_LABELS[k] === m.platform);
    if (!status || socials[status].status !== "link") continue;
    if (!m.hasAny) {
      gaps.push({
        id: `no-monetisation-${key}`,
        title: `No way to make money from your ${m.platform} audience`,
        stage: "buy",
        whereClientsFallOff: `Buy, people follow and watch you on ${m.platform}, but there is no booking link, lead magnet, paid offer, shop or link-in-bio that leads to one, so the attention never turns into income.`,
        whatTheyNeed: "One booking link and one lead magnet linked from this profile, plus one clear paid offer (coaching programme, course or membership) that visitors can see and buy.",
        whatTheyGain: "The audience you already have starts paying you, the same followers, views and likes turn into booked calls and sales instead of just attention.",
        priority: "high",
        area: "social",
      });
    }
  }
  // YouTube Partner Programme proxy, a distinct, medium gap.
  if (socials.youtube.status === "link" && youtube?.fetched && youtube.yppEligibleProxy === false) {
    gaps.push({
      id: "youtube-not-monetised",
      title: "YouTube channel is not monetised yet",
      stage: "discover",
      whereClientsFallOff: "Discover / Buy, your videos get views, but under 1,000 subscribers YouTube does not pay you for them, and there is no booking link or lead magnet in the description to earn from them another way.",
      whatTheyNeed: "Grow to 1,000 subscribers with consistent, search-titled videos, and put a booking link and lead magnet in every description meanwhile. Daniel makes AI videos and manages YouTube videos and video editing.",
      whatTheyGain: "Views that pay twice: ad revenue once you qualify, and booked calls from viewers who click through meanwhile.",
      priority: "medium",
      area: "social",
    });
  }

  // --- Gaps: where clients fall off, what they need, what they gain ---
  // Only when the coach actually gave a LinkedIn URL and we could not
  // read it. A coach with no LinkedIn gets the "No LinkedIn presence"
  // gap instead, never this one.
  if (linkedinProvided && !profileFetched && !input.screenshotUploaded) {
    gaps.push({
      id: "linkedin-unreadable",
      title: "LinkedIn profile could not be read automatically",
      stage: "discover",
      whereClientsFallOff:
        "We could not verify your headline, About or proof from your LinkedIn URL, so this part of the audit is incomplete.",
      whatTheyNeed:
        "Make your LinkedIn profile public, or use the screenshot fallback on the audit step so we can still review it.",
      whatTheyGain: "A complete, trustworthy audit, and no missed leaks hiding in your profile.",
      priority: "medium",
      area: "profile",
    });
  }
  if (profileFetched && !headlineIsClear(headline)) {
    gaps.push({
      id: "headline-unclear",
      title: "Headline does not say who you help or what changes",
      stage: "discover",
      whereClientsFallOff: "Discover, executives scan your headline for 2 seconds and move on if it is vague.",
      whatTheyNeed: "A headline in this shape: 'I help [who] achieve [result], book a free discovery call.'",
      whatTheyGain: "More profile visitors turning into followers and enquiries, instead of bouncing.",
      priority: "high",
      area: "profile",
    });
  }
  if (profileFetched && !hasText(about)) {
    gaps.push({
      id: "about-missing",
      title: "No About section, or it has no next step",
      stage: "follow",
      whereClientsFallOff: "Follow, people who like your posts open your profile, find no story and no next step, and leave.",
      whatTheyNeed: "A short About: who you help, the problem you solve, proof, and one clear call to action.",
      whatTheyGain: "More followers becoming warm leads who know exactly what to do next.",
      priority: "high",
      area: "profile",
    });
  }
  if (c.foundOnGoogle === false) {
    gaps.push({
      id: "not-found-on-google",
      title: "Not found on Google",
      stage: "discover",
      whereClientsFallOff: "Discover, people searching for help like yours never reach you, so you only get clients who already know your name.",
      whatTheyNeed: "A website and LinkedIn profile that Google can find: your name, what you do, and who you help, written in plain words on both.",
      whatTheyGain: "Strangers finding you while they are already looking for help, the cheapest leads you will ever get.",
      priority: "high",
      area: "profile",
    });
  }
  if (c.bookingInTwoTaps === false) {
    gaps.push({
      id: "booking-takes-too-long",
      title: "Booking takes more than two taps",
      stage: "book",
      whereClientsFallOff: "Book, interested people have to hunt for a way to book, message you and wait, and arrange a time by hand. Many never bother.",
      whatTheyNeed: "A booking link in your LinkedIn bio and on your website, so a warm lead can book in 30 seconds.",
      whatTheyGain: "More booked calls from the same traffic, and fewer warm leads lost in DMs.",
      priority: "high",
      area: "profile",
    });
  }
  if (!hasWebsite) {
    gaps.push({
      id: "no-website",
      title: "No website",
      stage: "discover",
      whereClientsFallOff: "Discover, you have nowhere credible to send warm LinkedIn traffic, so trust drops.",
      whatTheyNeed: "A simple one-page website: who you help, proof, your offer, and a booking link.",
      whatTheyGain: "A place that turns LinkedIn attention into booked calls, even while you sleep.",
      priority: "high",
      area: "website",
    });
  }
  if (c.emailsListMonthly === false) {
    gaps.push({
      id: "not-emailing-list",
      title: "Not emailing your list every month",
      stage: "nurture",
      whereClientsFallOff: "Nurture, leads you already won go cold because nothing reminds them you exist, so when they are ready they book someone else.",
      whatTheyNeed: "One email a month to your list: one useful lesson, one story, one offer. An email capture on your website, a free guide, checklist or free call, so the list keeps growing.",
      whatTheyGain: "A list you own that keeps warming itself, old leads coming back to book instead of going quiet forever.",
      priority: "high",
      area: "website",
    });
  }
  if (!hasLeadMagnet) {
    gaps.push({
      id: "no-lead-magnet",
      title: "No lead magnet",
      stage: "capture",
      whereClientsFallOff: "Capture, there is nothing free and useful for a visitor to say yes to, so they leave empty-handed.",
      whatTheyNeed: "One lead magnet: a short PDF, checklist, video or free audit that solves one small problem.",
      whatTheyGain: "More strangers becoming leads you can nurture, instead of one-time visitors.",
      priority: "high",
      area: "funnel",
    });
  }
  if (!hasFunnel) {
    gaps.push({
      id: "no-funnel",
      title: "No funnel / follow-up sequence",
      stage: "nurture",
      whereClientsFallOff: "Nurture, leads go cold because nothing follows up after the first touch.",
      whatTheyNeed: "A simple funnel: lead magnet → thank-you page with booking link → 3-5 follow-up emails.",
      whatTheyGain: "Leads who would have gone cold get reminded, trust builds, and more of them book.",
      priority: "high",
      area: "funnel",
    });
  }
  if (c.hasTestimonials === false) {
    gaps.push({
      id: "no-testimonials",
      title: "No testimonials or proof visible",
      stage: "buy",
      whereClientsFallOff: "Buy, executives buy proof, not promises. Without it, they hesitate at the final step.",
      whatTheyNeed: "Two or three short testimonials with a name, role and result, on LinkedIn and on your website.",
      whatTheyGain: "More warm leads saying yes, because someone like them already got a result.",
      priority: "high",
      area: "profile",
    });
  }
  if (activeSocials.length <= 1) {
    gaps.push({
      id: "one-channel-only",
      title: "Only one active social channel",
      stage: "discover",
      whereClientsFallOff: "Discover, if LinkedIn slows down or one post flops, you have no second place clients can find you.",
      whatTheyNeed: "One second channel you actually use, for most coaches, Instagram or YouTube.",
      whatTheyGain: "A second stream of discovery, so you are not dependent on one platform.",
      priority: "low",
      area: "social",
    });
  }
  // --- YouTube gaps, Daniel offers AI video creation, YouTube
  // management and video editing, so each gap names that fix. ---
  if (yt.status === "dont_have") {
    gaps.push({
      id: "youtube-no-channel",
      title: "No YouTube channel",
      stage: "discover",
      whereClientsFallOff:
        "Discover, executives search YouTube for help before they buy. With no channel, you are invisible on the world's second-biggest search engine.",
      whatTheyNeed:
        "A YouTube channel with a clear name, a short intro video, and your booking link in the description. Daniel makes AI videos and manages YouTube channels and video editing.",
      whatTheyGain:
        "A second stream of clients finding you while you sleep, video builds trust faster than a post ever can.",
      priority: "medium",
      area: "social",
    });
  }
  if (yt.status === "link" && youtube?.fetched) {
    if ((youtube.daysSinceLastUpload ?? 0) > 30) {
      gaps.push({
        id: "youtube-stale",
        title: `No YouTube video for ${youtube.daysSinceLastUpload} days`,
        stage: "follow",
        whereClientsFallOff:
          "Follow, subscribers forget a quiet channel, and YouTube stops recommending it. Warm viewers drift away.",
        whatTheyNeed:
          "A simple upload rhythm, even one short AI video a week, edited and posted for you. Daniel offers AI video creation and YouTube management.",
        whatTheyGain: "Staying in front of subscribers so they think of you first when they are ready to buy.",
        priority: "medium",
        area: "social",
      });
    }
    if ((youtube.videoCount ?? 0) > 0 && (youtube.videoCount ?? 0) < 5) {
      gaps.push({
        id: "youtube-too-few-videos",
        title: "Only a few YouTube videos",
        stage: "discover",
        whereClientsFallOff:
          "Discover, with only a couple of videos, there is not enough for a visitor to binge and decide they trust you.",
        whatTheyNeed:
          "At least 5-10 short videos answering the questions executives actually ask, Daniel can create and edit them with AI.",
        whatTheyGain: "Enough video proof for a stranger to feel they already know you before the first call.",
        priority: "medium",
        area: "social",
      });
    }
    if (youtube.hasPlaylists === false) {
      gaps.push({
        id: "youtube-no-playlists",
        title: "No YouTube playlists",
        stage: "nurture",
        whereClientsFallOff:
          "Nurture, viewers watch one video and leave, instead of bingeing a playlist and warming up.",
        whatTheyNeed: "Playlists by topic (e.g. “For Executives”, “Client Results”) so one view turns into three or four.",
        whatTheyGain: "Longer watch time and warmer viewers who arrive at your booking link already convinced.",
        priority: "low",
        area: "social",
      });
    }
    if (youtube.hasBookingLink === false) {
      gaps.push({
        id: "youtube-no-booking-link",
        title: "No booking link in your YouTube description",
        stage: "book",
        whereClientsFallOff:
          "Book, viewers who like your videos have nowhere to book a call, so the interest cools off.",
        whatTheyNeed: "A booking link at the top of your channel description and in every video description.",
        whatTheyGain: "Video views turning into booked calls instead of just views.",
        priority: "high",
        area: "social",
      });
    }
    if ((youtube.subscriberCount ?? 0) < 100 && (youtube.videoCount ?? 0) >= 5) {
      gaps.push({
        id: "youtube-low-reach",
        title: "YouTube videos are not reaching people yet",
        stage: "discover",
        whereClientsFallOff:
          "Discover, you are posting, but titles and descriptions are not bringing new viewers in.",
        whatTheyNeed:
          "SEO titles and descriptions that match what executives search for, plus consistent uploads. Daniel manages YouTube videos and video editing.",
        whatTheyGain: "Your existing videos working harder, more views from search, not just from your own posts.",
        priority: "medium",
        area: "social",
      });
    }
  }
  if (yt.status === "link" && !youtube?.fetched) {
    gaps.push({
      id: "youtube-unreadable",
      title: "YouTube rank could not be read automatically",
      stage: "discover",
      whereClientsFallOff:
        "We could not verify your subscribers, views or last upload, so this part of the audit is based on your answers only.",
      whatTheyNeed: "Check your channel link is public, or add a YouTube Data API key in the app settings so we can read your rank live.",
      whatTheyGain: "A true rank report, subscribers, views and recency, instead of a guess.",
      priority: "low",
      area: "social",
    });
  }
  // --- Per-stage scores (0-100) ---
  const stageChecks: Record<string, Array<boolean | null>> = {
    discover: [
      hasWebsite,
      profileFetched || Boolean(input.screenshotUploaded),
      activeSocials.length >= 2,
      youtube?.fetched ? youtube.score >= 40 : null,
      c.foundOnGoogle,
    ],
    follow: [profileFetched ? headlineIsClear(headline) : null, hasText(about)],
    capture: [hasLeadMagnet, c.emailsListMonthly, hasWebsite],
    nurture: [hasFunnel, c.emailsListMonthly, hasLeadMagnet],
    book: [c.bookingInTwoTaps, hasWebsite],
    buy: [c.hasTestimonials, c.bookingInTwoTaps, hasExperience || c.hasTestimonials === true],
  };
  const stageScores: StageScore[] = STAGES.map(({ stage, label }) => {
    const vals = stageChecks[stage].filter((v): v is boolean => v !== null);
    const score = vals.length === 0 ? 50 : Math.round((vals.filter(Boolean).length / vals.length) * 100);
    return {
      stage,
      label,
      score,
      status: statusFor(score),
      summary:
        score >= 70
          ? `${label} looks strong, keep it up.`
          : score >= 40
            ? `${label} is leaking, fix the items below first.`
            : `${label} is your biggest leak right now.`,
    };
  });

  // --- Online visibility percentages (0-100 each) ---
  // Each percentage is the share of its listed checks that pass.
  // Checks with no answer (null) are left out, so an unanswered
  // question never drags a percentage down.
  const pct = (vals: Array<boolean | null>): number => {
    const known = vals.filter((v): v is boolean => v !== null);
    if (known.length === 0) return 0;
    return Math.round((known.filter(Boolean).length / known.length) * 100);
  };
  // % Found Online, how findable they are on Google and the like.
  // Inputs: has a website, LinkedIn profile could be read, headline is
  // clear, About section exists, 2+ active social channels, YouTube
  // channel exists / could be ranked, found on Google (quick check).
  const foundOnline = pct([
    hasWebsite,
    profileFetched || Boolean(input.screenshotUploaded),
    profileFetched ? headlineIsClear(headline) : null,
    profileFetched ? hasText(about) : null,
    activeSocials.length >= 2,
    yt.status === "link" ? Boolean(youtube?.fetched || yt.url.trim()) : null,
    c.foundOnGoogle,
  ]);
  // % Converts Audience, how well profiles/website turn visitors into
  // leads/bookings. Inputs: booking in two taps, lead magnet, emails
  // list monthly, testimonials/proof, a funnel, YouTube booking link
  // (when the channel was read).
  const convertsAudience = pct([
    c.bookingInTwoTaps,
    hasLeadMagnet,
    c.emailsListMonthly,
    c.hasTestimonials,
    hasFunnel,
    youtube?.fetched ? Boolean(youtube.hasBookingLink) : null,
  ]);
  // % Found by New People, how well they get discovered by new people.
  // Inputs: YouTube rank score ≥ 40 (when read), 2+ active social
  // channels, LinkedIn headline clear, has a website, found on Google.
  const foundByNew = pct([
    youtube?.fetched ? youtube.score >= 40 : null,
    activeSocials.length >= 2,
    profileFetched ? headlineIsClear(headline) : null,
    hasWebsite,
    c.foundOnGoogle,
  ]);
  const visibility = {
    foundOnline,
    convertsAudience,
    foundByNew,
    foundOnlineNote:
      foundOnline >= 70
        ? "People can find you, your website, LinkedIn and other profiles are visible and clear."
        : foundOnline >= 40
          ? "You are partly findable, some places clients look for you are missing or unclear."
          : "Hard to find online, clients searching for help like yours may never reach you.",
    convertsAudienceNote:
      convertsAudience >= 70
        ? "Visitors have a clear next step, booking link, lead magnet and proof are in place."
        : convertsAudience >= 40
          ? "Some visitors convert, but others leave with no booking link, lead magnet or clear offer."
          : "Most visitors leave without becoming a lead, there is little for them to say yes to.",
    foundByNewNote:
      foundByNew >= 70
        ? "New people keep discovering you, posting, video and more than one channel are working."
        : foundByNew >= 40
          ? "Some new people find you, but posting and reach are uneven, so discovery slows down."
          : "Few new people find you, you are mostly reaching people who already know you.",
  };

  const score = Math.round(stageScores.reduce((s, x) => s + x.score, 0) / stageScores.length);
  const topGap = gaps.find((g) => g.priority === "high");

  return {
    score,
    visibility,
    stageScores,
    gaps,
    profileChecks,
    websiteChecks,
    profileFetched,
    profile,
    youtube: youtube ?? null,
    youtubeChecks,
    socialFetch,
    unusedOpportunities,
    platformViews,
    monetisation,
    needsScreenshot: linkedinProvided && !profileFetched && !input.screenshotUploaded,
    summary:
      gaps.length === 0
        ? "No major leaks found. Your profile, website and funnel are covering the basics, focus on consistency and proof."
        : topGap
          ? `Your biggest leak is ${topGap.title.toLowerCase()}. Fix that first, ${topGap.whatTheyGain}`
          : `We found ${gaps.length} leak(s). Work through them in priority order below.`,
  };
}
