# Leak Finder

Find exactly where coaching clients are falling off, for executive coaches, LinkedIn-first.

A coach pastes their LinkedIn URL, adds their website, lead magnet and funnels, and gets a live audit:
The analysis uses their website, lead magnet and funnels plus LinkedIn. LinkedIn is the main social and the one Bright Data accesses; Instagram, Facebook, X, TikTok and YouTube are secondary, each with Not using / Don't have options.
a score out of 100, a funnel view (Discover → Follow → Capture → Nurture → Book → Buy),
every missing piece listed, and what they stand to gain when each one is fixed.
A **Message an Expert** button on the results page lets them contact Daniel via LinkedIn, email, or a call booking.

**Professional URL-only LinkedIn flow:** the app fetches the live public profile via Bright Data.
No LinkedIn login is needed from the coach or from Daniel. No screenshot as the main step.

**Fallback only:** if Bright Data cannot read a profile (private / blocked / no data),
the app, and only then, offers an optional screenshot upload to still complete the audit.
No login is asked for.

---

## What is inside

| File | What it does |
|---|---|
| `src/config.ts` | **Edit this one file** for the app name and Daniel's LinkedIn / email / Calendly / WhatsApp links, already filled in with his real details. Nothing else hardcodes them. |
| `src/lib/brightdata.ts` | Calls Bright Data to fetch a LinkedIn profile by URL. Returns `{error:'unavailable'}` gracefully on failure. Also exports `fetchBrightDataRows()`, the generic dataset trigger/poll reused by YouTube, TikTok and Facebook. |
| `src/lib/youtube.ts` | **YouTube rank check.** YouTube Data API v3 first (`YOUTUBE_API_KEY`), then Bright Data YouTube dataset, then form answers only. Returns subscribers, views, video count, last upload, playlists, booking link, and a 0-100 rank score/label. |
| `src/lib/socials.ts` | **Views & engagement for every social.** Bright Data dataset if set (Instagram, X, TikTok, Facebook), else a direct public-page fetch, TikTok / Facebook open freely on the web, no login, no OAuth, no screenshot. Falls back to form answers only. Returns followers, posts, total/avg views, avg likes/comments, engagement rate, last post. |
| `src/lib/monetisation.ts` | **Monetisation check.** Scans bio / About / description / links / posts for booking link, lead magnet, email funnel, paid offer, shop, link-in-bio that leads to an offer, affiliate/sponsor, plus the YouTube Partner Programme proxy. A link-in-bio that is just social links does not count. |
| `src/lib/audit.ts` | Rule-based audit engine (no LLM needed). Score 0-100, per-stage scores, gaps with where clients fall off / what they need / what they gain. Works even with no profile data. YouTube gaps name Daniel's AI video / YouTube management / video editing fix. “Not using this for work” is never a gap, it is recorded as an unused-channel opportunity. Now also builds per-platform views and monetisation, and adds a high-priority "No way to make money from this audience" gap when a live channel has none. |
| `src/lib/sheets.ts` | Appends every submission to Google Sheets. Best-effort, never crashes the audit if Sheets is not set up. `socials_json` records the exact status per platform (`link` / `not_using` / `dont_have`), plus YouTube rank columns. |
| `src/app/page.tsx` | Landing page. |
| `src/app/audit/page.tsx` | **Dynamic wizard** (see “The audit flow”): name + website → pick your business socials → one link page per picked social (with “How to get this link”, views/engagement ranges, monetisation taps) → lead magnets & funnels → 4 quick checks → email LAST + “Analysing your LinkedIn…” loading + screenshot fallback (LinkedIn only, on Bright Data failure). Form state persists in sessionStorage across steps. |
| `src/app/results/page.tsx` | Score, YouTube rank card, unused-channel notes, funnel, gaps, profile vs website checks, Message an Expert modal. |
| `src/app/api/audit/route.ts` | POST audit → Bright Data (LinkedIn) + YouTube rank + TikTok/Facebook public reads in parallel → audit → save to Sheet → return result. |
| `src/app/api/youtube-rank/route.ts` | POST `{url}` → live YouTube rank preview for the YouTube step. |
| `src/app/api/submit/route.ts` | POST submission → Sheet, with a local `data/submissions.jsonl` fallback. |
| `src/components/ChatBot.tsx` | **Free chatbot.** Floating green chat button, bottom right, on every page (mounted in `src/app/layout.tsx`). Opens an “Ask LeakFinder” panel with a greeting, quick tap buttons and a text input. Rule based only, no LLM, no API key, no third party. |
| `src/lib/chatbot.ts` | Chatbot brain: keyword matching only. Answers what LeakFinder is, how the audit works, what it checks, what you get, that the audit is free, how to book a call with Daniel, and what happens with your email. Anything else gets an honest “I do not know that yet” plus the quick buttons and Daniel's booking link. Also extracts an email address from a message. |
| `src/app/api/chat-lead/route.ts` | POST `{ email, message? }` → saves a chat lead to the same Google Sheet (marked `source: "chat"`, message in the gaps column), with a local `data/chat-leads.jsonl` fallback when Sheets is not configured. The chatbot posts here when a visitor types an email so Daniel can follow up. |
| `src/app/api/upload-screenshot/route.ts` | POST screenshot upload (LinkedIn fallback only). |

## Results, three online-visibility percentages

Next to the 0-100 score, the results page shows three big percentages, each with a
progress ring/bar, red / amber / green colouring, and a one-line plain-English explanation.
They are calculated in `src/lib/audit.ts` as the share of their listed checks that pass
(unanswered checks are left out, so they never drag a percentage down):

- **% Found Online**, how findable they are on Google and the like.
  Inputs: has a website, LinkedIn profile could be read, headline is clear, About exists,
  2+ active social channels, YouTube channel exists / could be ranked.
- **% Converts Audience**, how well profiles/website turn visitors into leads/bookings.
  Inputs: booking in two taps (quick check), lead magnet, emailing list monthly (quick check),
  testimonials/proof (quick check), a funnel, YouTube booking link (when the channel was read).
- **% Found by New People**, how well they get discovered by new people.
  Inputs: YouTube rank score ≥ 40 (when read), 2+ active social
  channels, LinkedIn headline clear, has a website, found on Google (quick check).

The three percentages also appear as a small summary at the top of the results page
and are saved to the Google Sheet as `found_online_pct`, `converts_audience_pct` and
`found_by_new_pct`.

## Views & monetisation, per platform

Every audit now checks **views and all**, and **if the coach has any method to monetise**, for every social, not just YouTube.

### Views & engagement (per platform)

| Platform | What is shown |
|---|---|
| YouTube | Subscribers, total views, **avg views/video**, video count, last upload, rank |
| Instagram | Followers, posts count, **avg likes/post, avg comments/post**, Reels count, avg Reel views where returned |
| TikTok | Followers, total likes, video count, **avg views/video**, avg engagement rate, posts in the last 30 days |
| Facebook Page | Followers, likes, posts/month, last post date, avg reactions/comments per post, Reels count |
| X | Followers, following, posts, avg likes/reposts per post where returned |
| LinkedIn | Headline, About, followers/connections where returned, post engagement where returned |

A dash on the results page means the source did not return that number, it is never invented. The fields live in `src/lib/types.ts` (`PlatformViews`) and are built in `src/lib/audit.ts` from the fetched profile + recent posts.

### How they make money (or don't)

For each platform the audit checks the bio / About / description / links / featured / posts text (case-insensitive) for **any** of these methods, in `src/lib/monetisation.ts`:

- Booking link (Calendly, Cal.com, Acuity, "book a call")
- Lead magnet / freebie (PDF, guide, checklist, webinar, free call, quiz)
- Email capture / newsletter / funnel
- Shop / product (Instagram Shop, TikTok Shop, Facebook Shop, Gumroad, Stan Store)
- Paid offer / course / coaching program / membership (course, program, membership, join, enrol, $ price, buy)
- Affiliate / sponsor links
- Link-in-bio (Linktree, Beacons, Stan), and whether it actually leads to a booking/offer or is just social links

The results page has a **"How they make money (or don't)"** section per platform: methods found vs missing, and the top gap. If a live channel has **no** method at all, a high-priority gap is added: *"No way to make money from your [platform] audience"*, with what they need and what they stand to gain.

YouTube gets its own monetisation check: Partner Programme eligibility (1,000 subs + 4,000 watch hours, the coach enters watch hours on the YouTube step, so the check is real when hours are given, with the exact shortfall shown; when hours are blank it falls back to the subscriber proxy and says so), channel memberships, Super Thanks, affiliate links in the description, and sponsored videos in recent titles. Under 1,000 subs it adds the gap *"YouTube channel is not monetised yet"*.

The coach's own answers count too: a lead magnet or funnel they pasted, or a booking link they said is in their bio, counts as found even if the fetched text does not mention it, but the results page labels that "Based on your answers", not "Checked live".

### Bright Data vs free web, FREE FIRST (Daniel's rule)

Platforms that can be viewed very well for free must **NOT** use Bright Data. Paid credits are spent only where free viewing is poor.

| Platform | Free first | Bright Data |
|---|---|---|
| YouTube | YouTube Data API v3 (free, 10,000 units/day), then direct public-web fetch of the channel page | **Last fallback only**, `BRIGHTDATA_YOUTUBE_DATASET_ID` is optional, never required or primary |
| TikTok | Direct public-web fetch, no login | Fallback only if the public fetch fails/blocked, `BRIGHTDATA_TIKTOK_DATASET_ID` |
| Facebook | Direct public Page fetch, no login | Fallback only if the public fetch fails/blocked, `BRIGHTDATA_FACEBOOK_DATASET_ID` |
| X | Free public web first | Fallback only if blocked, `BRIGHTDATA_X_DATASET_ID` |
| Instagram | Free web is limited/blocked | **Primary**, `BRIGHTDATA_INSTAGRAM_DATASET_ID` |
| LinkedIn | Free is very poor when logged out | **Primary**, `BRIGHTDATA_DATASET_ID` (LinkedIn Profile Scraper API dataset) |

Bright Data's Social Media Scraper API has 94 scrapers across Facebook, Instagram, TikTok, X, LinkedIn and YouTube, returning posts, profiles, comments, followers, hashtags and engagement metrics. $1.50 per 1,000 records pay-as-you-go, 5,000 free records/month.

Limits: no Instagram hashtag/keyword search, no Instagram stories, and no follower lists on any platform, so views/followers/averages come from the profile row + recent posts, never from a follower list. Public pages do not show per-post likes/comments/views, so those fields stay blank until Bright Data is set up for that platform.

**Source is recorded, not hidden:** every fetch records its `source` (`youtube-api` | `public-web` | `brightdata` | `unavailable`) in the audit result, and the results page shows it per platform ("Read via Public web (free)" / "Bright Data (fallback, free web failed)" / "YouTube API (free)"), so Daniel can see no paid credits were wasted on free-viewable platforms.

Cost for Daniel: 5,000 free records/month on his account, untouched so far. Live lookup must use the Scraper API datasets, **not** the bulk "people profiles" dataset `gd_l1viktl72bvl7bjuj0` ($250 minimum order, separate from free credits, do not buy it for live lookup). YouTube Data API key is free.

Priority in code (`src/lib/socials.ts`, `src/lib/youtube.ts`, `src/lib/brightdata.ts`): **free first → Bright Data fallback → form answers only**. Never requires a login. Screenshot fallback is only for LinkedIn when Bright Data fails.

New env vars (all optional, the audit still works without them, with fewer live numbers):
`BRIGHTDATA_INSTAGRAM_DATASET_ID` (primary for Instagram), `BRIGHTDATA_X_DATASET_ID` (fallback only), plus the existing fallback-only `BRIGHTDATA_YOUTUBE_DATASET_ID`, `BRIGHTDATA_TIKTOK_DATASET_ID`, `BRIGHTDATA_FACEBOOK_DATASET_ID`.

## Homepage copy, and the real logo

Smart, future-focused, for **executive coaches first**, no hype guarantees.
**Hero and footer, Dec 2026, from Daniel's own landing page design**
(`workspace/user/media_library/image/LeakFinder_Revenue_Insights_Landing_Page.png`).
Headline (in `src/config.ts` as `APP_TAGLINE`), large bold black with the last line in green:
“Your Business Is Losing Revenue. Find Out Where.”
This REPLACES the old 2027 headline (“Find out why you'll lose executive clients in 2027,
before you lose them.”), which is gone from the homepage. Subline, Daniel's confirmed
wording, use it exactly (in `src/config.ts` as `APP_WELCOME`):
“Built for executive coaches and service businesses that want to scale.”
Then the design subcopy (in `src/config.ts` as `APP_DESCRIPTION`):
“LeakFinder uncovers the gaps in your customer journey, sales process, and follow-up systems
so you can stop losing opportunities and make more of the traffic you already have.”
Header: real logo, nav “How It Works” and “Features”, green pill “Find My Revenue Leaks”
(scrolls to the audit form). Hero: two columns on desktop (text left, live HTML/CSS dashboard
mockup right, stacks on mobile), light warm off white background. Buttons: green pill
“Find My Revenue Leaks” (scrolls to the form) and outline pill “See How It Works” (scrolls
to How it works). The mockup is built in code, not a screenshot: “Revenue Leak Overview”
card with a dark green sidebar (Dashboard, Reports, Insights, Recommendations, Settings),
“3 Revenue Leaks Identified”, a small green line chart, Problem Areas (Lead Follow-Up High,
Conversion Funnel Medium, Customer Retention Medium) and Recommended Actions with green
checks, with a large soft green blob behind it. The three visibility percentages sit under
the hero, still labelled as an example.

**Logo:** Daniel's real emblem lives at `public/leak-finder-logo.png` (circular green ring,
black L + green F monogram with a green droplet, “LeakFinder” + “FIND LEAKS. SAVE MORE.”).
It is used in the header and results page (`<img src="/leak-finder-logo.png" alt="Leak Finder">`).
The hero does NOT have the logo, logo in the header only.
Never generate a fake logo. Brand: green / white / black with a bit of gold. No generic
gradients, no robot/AI icons, no purple/blue AI clichés, clean white space, simple type,
plain-English copy.

**No em dashes, anywhere.** Daniel's rule: no em dash characters at all in the copy.
Every em dash was replaced with a comma, period or colon (Dec 2026, all of `src/` + README).
Missing values show as “-”, number ranges use a plain hyphen (1,000-5,000). Check by
searching src/ and README.md for the em dash and en dash characters (must return nothing).

**Try the audit button:** the main button is in the hero, right under the headline/subline
(“Find My Revenue Leaks →”, scrolls to the form in the luxury section below), plus one in
the header and one in the footer banner at the end of the page.

**The audit form lives in the luxury section:** where the white section was, that is where
the form is. The homepage luxury section (“Quiet work. Serious results.”) holds the name
and website inputs, visible by default on the homepage, with a Start button. Filling them
in and starting saves them to sessionStorage (`leak-finder-form`) and takes the visitor to
`/audit` with name and website already carried over, no retyping. The rest of the flow is
unchanged: pick your business socials, link pages only for picked socials, lead magnets and
funnels, Quick checks, email last, then results. The hero button scrolls to the form.

**Colour correction, Dec 2026 (Daniel): the stark white background looked off, it is gone.**
The page base is warm off white (`#f7f5ee`), no pure white blocks. The hero and the footer
are light warm off white. The luxury/form section keeps the blended premium palette, deep
green flowing into black, with soft gold accents and warm off white text, and the How it
works, Features and Reviews sections stay on that dark blended palette, so the page reads
light, dark band, dark sections, light footer. Cards in the dark sections are soft dark
glass (`bg-white/[0.05]`, `border-white/10`), inputs are dark with warm off white text, gold
is used for rules, rings and the main buttons. This supersedes the old stark white luxury
section. The form stays in that section, just on the blended premium colours. The audit
(`/audit`) and results (`/results`) pages are covered by the same Light / Dark theme
toggle below, so both themes now cover all pages.

**Light / Dark theme toggle (Daniel, Dec 2026):** default theme is Dark, the current
deep green into black premium look, exactly as the site looks now, on first visit, with
no system preference override. The white Light theme is the alternate, in the style of
Daniel's own design image: light warm white background, black headline with green second
line, green pill buttons, soft white cards, dashboard mockup as in that image. A toggle
button sits in the header on every page (homepage, `/audit`, `/results`), at least 44px
tall, showing a moon plus “Dark” when on Dark and a sun plus “Light” when on Light, and
it switches every section at once: hero, mockup, scores, form section, wizard, results,
reviews slider, footer banner. The choice is saved in localStorage
(`leak-finder-theme`) and sticks on the next visit. An inline script in `layout.tsx`
sets `data-theme` before paint, so there is no flash of the wrong theme. The logo stays
readable in both themes: Light shows the original emblem, Dark shows a reworked
transparent variant (`public/leak-finder-logo-dark.png`, white pixels made transparent,
black ink remapped to warm off white, green brightened, gold kept) with only a subtle
gold outline and no white disc behind it. This also fixes the old issue where `/audit`
and `/results` stayed white while the homepage was dark: both themes now cover all pages.

**Header and hero blend as one continuous band (Daniel, Dec 2026):** in Dark, header
and hero share one gradient band (`.lf-hero-band`,
`linear-gradient(180deg, #0a2e1d, #06231a, #0a0a0a)`), no seam, no divider line. In
Light, both are the same warm off white. The mockup and its green blob sit on the hero
background in both themes. Neon mint greens were toned down to a richer emerald in Dark.
The header is one small step darker than the hero in both themes, as a fade: darker at
the very top, transparent at the header's bottom edge, so it still reads as one band.
Dark header top is about `#061d12` against the band top `#0a2e1d`; Light header top is
about `#e5e2d8` against the hero `#f7f5ee`. The `/audit` and `/results` headers are the
same small step darker than their pages (Light `#f1eee2`, Dark `#0c1710`). Logo, nav,
toggle and Find My Revenue Leaks stay readable in both themes.

**Reviews:** a “What coaches say” section with Daniel’s 6 real client reviews, exactly as
he sent them, as a fast slider. Auto-advances every 3 seconds, loops, with dots and prev/next
arrows, swipeable on mobile, pauses on hover/touch. One review at a time on mobile.
1. Sarah Mitchell, Executive Coach. 2. James Carter, Executive Coach.
3. Rebecca Thompson, Executive Coach. 4. Michael Bennett, Executive Coach.
5. David Anderson, Business Consultant. 6. Olivia Brooks, Executive Coach.
No invented reviews, no changes to the wording.

**Footer:** from Daniel's own design, a dark green to black gradient banner with rounded
corners, large white heading “Every Missed Opportunity Has a Cost.”, subcopy “Find the gaps
in your business before they cost you another opportunity.”, a green pill “Find My Revenue
Leaks” button (scrolls to the audit form), and a green bar chart with an upward arrow on
the right. Below the banner, a small footer line with Daniel's real links: femidaniel.com
(a real link to https://femidaniel.com, opens in a new tab), danielisagod001@gmail.com,
LinkedIn https://www.linkedin.com/in/momodu-daniel-40298b326/, Calendly
https://calendly.com/danielisagod/30min.

**Chatbot, simple and free (Daniel chose this on 2026-12-03):** a floating green chat
button, bottom right, on every page. It opens an “Ask LeakFinder” panel with a greeting,
four quick tap buttons (“Start my audit”, “How does it work?”, “Book a call with Daniel”,
“What does it check?”) and a text input. It is rule based only, keyword matching in
`src/lib/chatbot.ts`, no LLM call, no API key, no cost. It answers what LeakFinder is,
how the audit works, what it checks, what you get, that the audit is free, how to talk
to Daniel (Calendly, email, LinkedIn, femidaniel.com), and what happens with your email.
Anything it cannot answer says so and offers the quick buttons and the booking link.
“Start my audit” scrolls to the form on the homepage (or goes to `/audit` from other
pages); “Book a call with Daniel” opens Calendly in a new tab. If a visitor types an
email address, the chatbot saves it as a chat lead via `POST /api/chat-lead` to the
same Google Sheet (marked as a chat lead), with a `data/chat-leads.jsonl` fallback.
Panel colours come from `--chat-*` CSS variables in `globals.css`, so it follows the
Light / Dark theme toggle (Dark is the default theme), and on mobile it fits the screen
with a close button. No em dashes.

## Preview first, do not push to GitHub yet

Daniel wants to see a preview before moving the code to GitHub, so all edits can be
made at once, including on the per-social pages. The code in this folder is the preview
source, run it locally (`npm run dev`) or deploy a Vercel preview from it, review it,
then push to GitHub when he is happy.

## The audit flow, name first, pick your socials, email last

Mobile-first: one question per screen, big tap targets (min 44-52px), a progress bar,
and a sticky Next button at the bottom. The steps are built dynamically from what the
coach picks, the total step count changes (e.g. “Step 3 of 7”):

1. **Your name & website**, name first, website second. No email here. “I don’t have a website” locks the website box. This first step also lives on the homepage, in the luxury section, so a visitor can start the audit right there, and the name and website carry over to `/audit` with no retyping.
2. **Which social accounts do you use for your business?**, tap-to-select cards for LinkedIn, Instagram, Facebook, X, TikTok, YouTube (multi-select, in pick order). Each card also has a small “Not using this” option. Only the socials picked here get a link page.
3. **One link page per picked social, in pick order**, each with the platform name, a link input, a short **“How to get this link”** note in plain English (e.g. LinkedIn: “Open your LinkedIn profile, tap Share, then Copy link, paste it here.”), the platform’s views/engagement questions (rough follower / likes / views ranges, never exact numbers) and monetisation taps (booking link, lead magnet, email funnel, paid offer, shop, link-in-bio, affiliate; YouTube adds watch hours + memberships / Super Thanks), plus Not using / Don’t have with Undo. YouTube also has a “Check my rank” preview (subscribers, views, videos, last upload, rank label).
4. **Lead magnets & funnels**, its own page, as before.
5. **Quick checks**, four large Yes / No / Not sure questions: found on Google, proof/testimonials visible, booking in two taps, emailing their list monthly. A “No” feeds the score and shows up in the report as a named leak. “Not sure” leaves the check out of the percentages.
6. **Your email, LAST**, “Where should we send your results?” Email is required to see the results; then “See my results →” runs the audit.

### “Not using this for work”, lock / disappear

Every social page has three buttons: **Add link**, **Not using this for work**, **Don’t have**.
Clicking “Not using this for work” (or “Don’t have”) **locks that social's box**: the input is
disabled and greyed out, marked “🔒 Not using this for work, locked” (or “Don’t have, locked”),
and its checks are skipped for that platform. Clicking **Undo, I do use [platform]** (or “Add link”)
unlocks it again. The choice is saved in sessionStorage as you move between steps, so the
results page and the Google Sheet see the exact status per platform (`link` / `not_using` / `dont_have`).

- `not_using` is **not** counted as a missing gap, it appears on the results page under
  “Channels you marked ‘Not using this for work’” as an unused-channel opportunity.
- `dont_have` **is** counted as missing (e.g. “No YouTube channel”).

Website, lead magnets and funnels have the same lock behaviour for “Don’t have”.

### YouTube rank check, setup

1. **Recommended (free):** Google Cloud Console → create a project → enable **YouTube Data API v3**
   → Credentials → Create API key. Paste it in Vercel as `YOUTUBE_API_KEY`.
   Free quota is 10,000 units/day; a channel lookup is ~1-3 units, so thousands of audits fit.
2. **Then public web:** if no API key is set, the app fetches the public channel page
   directly (free, no login) for title, description and subscriber count.
3. **Last fallback only:** set `BRIGHTDATA_YOUTUBE_DATASET_ID` (with `BRIGHTDATA_API_KEY`)
   and the app reads the public channel via Bright Data, only if both free reads failed.
   This env var is optional fallback only, never required or primary.
4. **If none of those work:** the YouTube step still works, the rank is marked
   “Could not be read automatically” and the audit uses the coach's answers only.
   The YouTube step also has a “Check my rank” button that calls `POST /api/youtube-rank`
   and shows subscribers / views / videos / last upload before the full audit runs.

### TikTok / Facebook / X, open freely on the web (free first)

TikTok, Facebook and X public profiles are read on the open web **first**, no login, no OAuth,
no screenshot. The app fetches the public page directly and reads its title / description /
follower hints. **Only if that fails or is blocked** does it try a Bright Data dataset for
that platform (`BRIGHTDATA_TIKTOK_DATASET_ID` / `BRIGHTDATA_FACEBOOK_DATASET_ID` /
`BRIGHTDATA_X_DATASET_ID`), and only when one is set. Instagram is the exception: Bright Data
is primary there because the free web is limited/blocked.
If both fail, it falls back to the coach's answers and marks the profile
“could not be read automatically”. The screenshot fallback is **only** for LinkedIn
when Bright Data cannot read it, never for TikTok, Facebook or X.

## Tech

Next.js 14 (App Router, TypeScript), Tailwind CSS, Vercel-ready. No database required for the MVP, results are passed via `sessionStorage` and leads are saved to Google Sheets.

---

## 1. Before you deploy, fill in your details (1 minute)

Open `src/config.ts` and replace the `TODO` placeholders:

```ts
// Already filled in with Daniel's real details, check them, don't share them in chat.
export const APP_NAME = "Leak Finder";
export const EXPERT = {
  name: "Momodu Daniel",
  WEBSITE: "https://femidaniel.com",
  LINKEDIN_URL: "https://www.linkedin.com/in/momodu-daniel-40298b326/",
  EMAIL: "danielisagod001@gmail.com",
  CALENDLY_URL: "https://calendly.com/danielisagod/30min",
  WHATSAPP_NUMBER: "", // leave empty to hide WhatsApp
};
```
Brand: green (primary), white background, black text, gold accents sparingly.

## 2. Bright Data setup (LinkedIn lookup, 5,000 free records/month)

1. Create a free account at https://brightdata.com, Daniel's account is already created (Account ID `hl_d7c6d904`, Pay as you go, 5,000 free credits untouched, Balance $7).
2. Go to **Data Products → Scraper API → LinkedIn Profile Scraper** and create a LinkedIn Profile dataset.
   Note the **Dataset ID** (it looks like `gd_...`).
   **Do NOT use the bulk "people profiles" dataset `gd_l1viktl72bvl7bjuj0`**, it is a bulk dataset (677M records, $250 minimum order), separate from the free credits. Live lookup must use the Scraper API dataset.
3. Go to your account / API settings and create an **API token** (it exists masked on the Connect page / Settings → Users and API keys).
4. You will add these two values as Vercel env vars in step 5:
   `BRIGHTDATA_API_KEY` = your token, `BRIGHTDATA_DATASET_ID` = your dataset ID.
5. Free tier: 5,000 records/month, then about $1.50 per 1,000 records pay-as-you-go
   (price checked Dec 2026, check brightdata.com before committing).
6. If you do **not** set these yet, the app still works: the audit runs from the
   coach's answers and marks the profile as “could not be read automatically”,
   then offers the screenshot fallback.

> How the code calls it: `POST /datasets/v3/trigger?dataset_id=...` with
> `[{ "url": "<linkedin-url>" }]`, then polls the snapshot until rows arrive.
> See `src/lib/brightdata.ts`. No key is stored in code, only in env vars.

## 3. Google Sheets setup (so Daniel sees every lead)

1. Create a new Google Sheet, e.g. named **Coach Audit Leads**.
2. Put these exact headers in row 1:
   `timestamp | name | email | linkedin_url | website | socials_json | lead_magnets | funnels | score | gaps | profile_fetched | screenshot_uploaded | youtube_rank | youtube_subscribers | youtube_views | youtube_videos | youtube_last_upload_days | found_online_pct | converts_audience_pct | found_by_new_pct | views_json | monetisation_json | instagram_followers | tiktok_followers | tiktok_avg_views | facebook_followers | youtube_avg_views | monetisation_summary`
   Daniel's sheet is already created, **"Leak Finder"** (Sheet ID `1SSFGFtmiI4YTgqevsnxVQ9IB7EVh8ZSnvIAJfI8xYcw`, single tab Sheet1, blank, no headers yet, private to only him). Add the headers above to row 1 of Sheet1, then share it as Editor with the service-account email in step 4.
3. In Google Cloud Console, create a project, enable the **Google Sheets API**,
   create a **Service Account**, and download its JSON key.
4. In your Sheet, click **Share** and share it as **Editor** with the service-account email
   (it ends in `@...iam.gserviceaccount.com`).
5. Copy from the Sheet URL the long ID between `/d/` and `/edit`, that is `GOOGLE_SHEET_ID`.
6. Add to Vercel env vars: `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`,
   `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (paste the private key on one line, with `\n` for line breaks).

If Sheets is not configured, submissions are saved to `data/submissions.jsonl`
as a safety net and the audit still completes, check the server logs for the warning.

## 4. Run it locally (optional test)

```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run dev                  # open http://localhost:3000
npm run build                # must pass before you deploy
```

## 5. Deploy to Vercel, 5 steps

1. **Push to GitHub:** create a new repo (e.g. `coach-leak-finder`), upload this whole folder, commit.
2. **Vercel → Add New → Project → Import** that GitHub repo. Framework is auto-detected as Next.js. Leave build settings as-is.
3. **Add env vars** in Vercel → Project → Settings → Environment Variables (all from `.env.example`):
   - `BRIGHTDATA_API_KEY`, `BRIGHTDATA_DATASET_ID`  ← paste these from your Bright Data account (you are creating it now, do NOT send them in chat)
   - `YOUTUBE_API_KEY`  ← YouTube Data API v3 key (free, see “YouTube rank check” above). Optional, the audit still works without it.
   - `BRIGHTDATA_YOUTUBE_DATASET_ID`, `BRIGHTDATA_TIKTOK_DATASET_ID`, `BRIGHTDATA_FACEBOOK_DATASET_ID`, `BRIGHTDATA_INSTAGRAM_DATASET_ID`, `BRIGHTDATA_X_DATASET_ID`, optional, only if you want Bright Data for those platforms (views / engagement / monetisation) instead of the YouTube API / open-web fetch.
   - Do NOT use the bulk dataset `gd_l1viktl72bvl7bjuj0` as `BRIGHTDATA_DATASET_ID`, $250 minimum order, separate from free credits. Live lookup uses the LinkedIn Profile Scraper API dataset.
   - `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`  ← paste these from your Google Sheet / service account (you are creating it now, do NOT send them in chat)
   - `NEXT_PUBLIC_APP_URL` = your Vercel URL, e.g. `https://coach-leak-finder.vercel.app`
   - `OPENAI_API_KEY`, optional, leave empty for now.
4. **Deploy.** Vercel gives you a free `*.vercel.app` URL.
5. **Add a subdomain (free on Hobby):** Vercel → Project → Settings → Domains → add e.g.
   `audit.yourdomain.com`, then add the CNAME record Vercel shows you at your domain registrar.
   Vercel provisions free SSL automatically. Hobby allows 50 domains per project.
   Note: Vercel lists Hobby as for personal, non-commercial use, if this becomes your main
   business lead machine, plan to move to Pro ($20/seat/month) later.

## 6. Test the live app

1. Open your Vercel URL, click **Start my free audit**.
2. Enter your name + website, pick 2 socials (e.g. LinkedIn + YouTube) on the picker,    only those 2 link pages should appear, in the order you picked them. Try “Not using this”
   on a card: it unpicks it. On a link page, try “Not using this for work”: its box
   locks and greys out, with an Undo button. Click “Check my rank” on the YouTube step,
   and add watch hours to test Partner Programme eligibility.
3. Walk through lead magnets & funnels, answer the 4 quick checks, add your email LAST,
   then click “See my results”.
4. You should see “Analysing your LinkedIn profile…” then a score + YouTube rank card + gaps + Message an Expert.
4. Check your Google Sheet, a new row should appear, with `socials_json` showing
   `not_using` / `dont_have` per platform and the YouTube rank columns filled in.
5. To test the fallback: paste a private / fake LinkedIn URL, you should get the
   elegant “We couldn’t read your profile automatically” screen with the optional screenshot upload.
   TikTok / Facebook should never ask for a screenshot.

## Screenshot fallback, production note

Uploaded screenshots are saved to `public/uploads/` locally. On Vercel the filesystem is
ephemeral and `public/` is read-only at runtime, so uploads will not persist across deploys.
The audit does not depend on the file persisting (it only records `screenshotUploaded=true`).
For durable storage, swap `src/app/api/upload-screenshot/route.ts` to Vercel Blob or S3, the route is isolated for exactly that change.

## What is placeholder vs working

- **Working now:** landing (blended deep green into black premium look, real logo, executive-coach headline + Daniel's confirmed subline, audit form in the luxury section on the homepage, 6 real reviews as a fast slider), dynamic audit flow (name + website → pick socials → link pages only for picked socials, with “How to get this link” → lead magnets & funnels → 4 quick checks → email last), one page per picked social with lock/unlock, rule-based scoring, YouTube rank check + Partner Programme eligibility from watch hours, TikTok/Facebook public reads, funnel, gaps, gains, expert modal, Sheets append, Bright Data lookup, screenshot fallback (LinkedIn only), per-platform views & engagement, per-platform monetisation check with a "How they make money (or don't)" results section.
- **Already filled in (edit `src/config.ts` only if they change):** Daniel's LinkedIn URL, email, Calendly link, app name (Leak Finder), green/white/black + gold brand.
- **Env vars to fill (never in chat / never in code):** Bright Data API key + dataset ID, YouTube Data API key, Google Sheet ID + service-account email + private key.
- **Optional / future:** `OPENAI_API_KEY` for AI vision review of a fallback screenshot. Not required, the audit works without it.

## Costs on the free tier

Vercel Hobby $0 · Bright Data 5,000 records/month free · Google Sheets API free within quota.
You only pay after the free Bright Data records run out (about $1.50 / 1,000 profiles).
