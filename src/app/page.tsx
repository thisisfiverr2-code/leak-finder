"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import AuditWizard from "@/components/AuditWizard";
import { APP_DESCRIPTION, APP_NAME, APP_WELCOME, EXPERT, LOGO_TAGLINE } from "@/config";

/** Daniel's 6 real client reviews, exactly as he sent them. No edits, no invented reviews. */
const REVIEWS: { name: string; role: string; quote: string }[] = [
  {
    name: "Sarah Mitchell",
    role: "Executive Coach",
    quote:
      "LeakFinder showed me where I was losing potential clients. I hadn't realised how many enquiries were going unanswered. It was exactly what my business needed.",
  },
  {
    name: "James Carter",
    role: "Executive Coach",
    quote:
      "We discovered several gaps in our follow-up process. Daniel guided my team through fixing them, and we now have a much clearer process for managing leads.",
  },
  {
    name: "Rebecca Thompson",
    role: "Executive Coach",
    quote:
      "I knew something wasn't working, but couldn't pinpoint it. Daniel identified the problem and fixed the gaps in my lead nurturing system. Excellent work!",
  },
  {
    name: "Michael Bennett",
    role: "Executive Coach",
    quote:
      "LeakFinder helped us see where prospects were dropping off. Daniel worked with us to fix the issues, and our lead management process is now much more organised.",
  },
  {
    name: "David Anderson",
    role: "Business Consultant",
    quote:
      "I was spending time attracting leads without properly converting them. Daniel identified the leaks and implemented the necessary fixes. Very valuable experience.",
  },
  {
    name: "Olivia Brooks",
    role: "Executive Coach",
    quote:
      "Such a useful tool. I discovered problems in my client acquisition process that I had overlooked for months. Now I know exactly what needs attention.",
  },
];

/** One of the three example percentages, exactly like the preview: a 92px
    ring in #35a968 next to the label and the plain-English note. */
function ExampleRing({ value, label, text }: { value: number; label: string; text: string }) {
  const size = 92;
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const off = c - (value / 100) * c;
  return (
    <div className="score-card">
      <svg
        className="score-ring"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${value} percent`}
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="7" stroke="rgba(140,155,142,.28)" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke="#35a968"
          strokeDasharray={c}
          strokeDashoffset={off}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text x="50%" y="50%" dy=".36em" textAnchor="middle" fontWeight="800" fontSize={size * 0.26} fill="currentColor">
          {value}%
        </text>
      </svg>
      <div>
        <h3>{label}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

/** Live HTML/CSS dashboard mockup from Daniel's design, not a screenshot. */
function DashboardMockup() {
  const sidebar = [
    { label: "Dashboard", icon: "⌂", active: true },
    { label: "Reports", icon: "▤", active: false },
    { label: "Insights", icon: "◐", active: false },
    { label: "Recommendations", icon: "✦", active: false },
    { label: "Settings", icon: "⚙", active: false },
  ];
  const problems = [
    { label: "Lead Follow-Up", level: "High", dot: "bg-red-500", pill: "bg-red-100 text-red-700" },
    { label: "Conversion Funnel", level: "Medium", dot: "bg-amber-500", pill: "bg-amber-100 text-amber-700" },
    { label: "Customer Retention", level: "Medium", dot: "bg-emerald-600", pill: "bg-emerald-100 text-emerald-700" },
  ];
  const actions = ["Improve lead follow-up process", "Optimize conversion flow", "Reduce customer churn"];
  return (
    <div className="relative">
      {/* Real photo behind the mockup, instead of the green gradient blob.
          A real picture of coaches at work reads human, not AI-made. */}
      <img
        src="/images/coach-hero.jpg"
        alt=""
        aria-hidden="true"
        className="absolute -right-6 -top-8 h-64 w-64 object-cover sm:h-80 sm:w-80"
        style={{ borderRadius: "58% 42% 55% 45% / 52% 60% 40% 48%" }}
      />
      <div className="lf-mockup relative flex overflow-hidden rounded-2xl border border-stone-200 bg-[#fdfcf7] text-left shadow-2xl">
        {/* Dark green sidebar, hidden on very small phones so the
            overview panel gets the full width. */}
        <div className="hidden w-32 shrink-0 bg-[#062e1a] px-3 py-4 text-white min-[480px]:block sm:w-40">
          <p className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
            <span className="flex items-end gap-[2px]" aria-hidden="true">
              <span className="h-2.5 w-1 rounded-sm bg-[#0e7a3d]" />
              <span className="h-3.5 w-1 rounded-sm bg-[#0e7a3d]" />
              <span className="h-4 w-1 rounded-sm bg-[#22c55e]" />
            </span>
            LeakFinder
          </p>
          <nav className="mt-5 space-y-1">
            {sidebar.map((item) => (
              <p
                key={item.label}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-medium sm:text-xs ${
                  item.active ? "bg-[#0e7a3d] text-white" : "text-stone-300"
                }`}
              >
                <span aria-hidden="true">{item.icon}</span> {item.label}
              </p>
            ))}
          </nav>
        </div>
        {/* Overview panel */}
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0a0a0a] sm:text-base">Revenue Leak Overview</h3>
            <span className="rounded-full border border-stone-200 bg-[#f7f5ee] px-2 py-1 text-[10px] font-semibold text-stone-600">
              Last 30 Days ⌄
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-start gap-4">
            <div className="flex min-w-[180px] flex-1 items-start gap-3 rounded-xl bg-[#fdf0ec] p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f59e0b] text-lg font-bold text-white" aria-hidden="true">
                !
              </span>
              <div>
                <p className="text-xs font-bold text-[#0a0a0a] sm:text-sm">3 Revenue Leaks Identified</p>
                <p className="mt-0.5 text-[11px] leading-snug text-stone-600">Action needed to recover lost opportunities.</p>
              </div>
            </div>
            <div className="w-32 shrink-0 sm:w-40">
              <svg width="100%" height="44" viewBox="0 0 160 44" aria-hidden="true">
                <path d="M0 34 L20 26 L40 30 L60 14 L80 20 L100 8 L120 16 L140 6 L160 10" fill="none" stroke="#0e7a3d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M0 34 L20 26 L40 30 L60 14 L80 20 L100 8 L120 16 L140 6 L160 10 L160 44 L0 44 Z" fill="#0e7a3d" opacity="0.12" />
              </svg>
              <span className="mt-1 inline-block rounded-full bg-[#0e7a3d] px-3 py-1 text-[11px] font-semibold text-white">
                View Details →
              </span>
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-bold text-[#0a0a0a]">Problem Areas</h4>
              <ul className="mt-2 space-y-2">
                {problems.map((p) => (
                  <li key={p.label} className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                    <span className="flex items-center gap-2 font-medium text-stone-700">
                      <span className={`h-2 w-2 rounded-full ${p.dot}`} aria-hidden="true" /> {p.label}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.pill}`}>{p.level}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#0a0a0a]">Recommended Actions</h4>
              <ul className="mt-2 space-y-2">
                {actions.map((a) => (
                  <li key={a} className="flex items-start gap-2 text-[11px] leading-snug text-stone-700 sm:text-xs">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0e7a3d] text-[10px] font-bold text-white" aria-hidden="true">
                      ✓
                    </span>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Reviews slider, exactly like the preview: a sliding track of all six
    cards, auto-advancing every 3 seconds, looping, with arrows and dots. */
function ReviewsSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % REVIEWS.length), 3000);
    return () => clearInterval(t);
  }, [paused]);

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + REVIEWS.length) % REVIEWS.length);

  return (
    <div
      className="rev-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current !== null) {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (dx < -40) go(1);
          if (dx > 40) go(-1);
        }
        touchX.current = null;
        setPaused(false);
      }}
    >
      <div className="rev-viewport">
        <div className="rev-track" style={{ transform: `translateX(-${index * 100}%)` }}>
          {REVIEWS.map((r) => (
            <article key={r.name} className="review-card">
              <blockquote>
                &ldquo;{r.quote}&rdquo;
              </blockquote>
              <p className="review-who">
                <strong>{r.name}</strong>
                <span>{r.role}</span>
              </p>
            </article>
          ))}
        </div>
      </div>
      <div className="rev-controls">
        <button type="button" className="rev-arrow" onClick={() => go(-1)} aria-label="Previous review">
          &larr;
        </button>
        <div className="rev-dots" aria-label="Choose a review">
          {REVIEWS.map((r, i) => (
            <button
              key={r.name}
              type="button"
              className={`rev-dot${i === index ? " active" : ""}`}
              aria-label={`Review ${i + 1}, ${r.name}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <button type="button" className="rev-arrow" onClick={() => go(1)} aria-label="Next review">
          &rarr;
        </button>
      </div>
    </div>
  );
}


export default function Home() {
  return (
    <main className="lf-home bg-[#f7f5ee] text-[#0a0a0a]">
      {/* Header and hero are one continuous premium band (.lf-hero-band):
          Dark, deep green into black; Light, the same warm off white. */}
      <div className="lf-hero-band">
      {/* Header, real logo, nav from the preview */}
      <header className="border-b border-stone-200/70 bg-[#f7f5ee]">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-3 justify-self-start">
            <Logo />
            <span className="hidden leading-tight min-[480px]:block">
              <span className="block text-lg font-bold text-[#0a0a0a]">{APP_NAME}</span>
              <span className="block text-[11px] font-semibold tracking-widest text-stone-500">{LOGO_TAGLINE}</span>
            </span>
          </Link>
          <div className="flex items-center justify-center">
            <ThemeToggle />
          </div>
          <div className="flex items-center justify-end gap-6">
            <nav className="hidden items-center gap-6 text-sm font-medium text-stone-700 sm:flex" aria-label="Main">
              <a href="#how" className="hover:text-[#0e7a3d]">How It Works</a>
              <a href="#scores" className="hover:text-[#0e7a3d]">Features</a>
            </nav>
            <a href="#how" className="min-h-[44px] rounded-full bg-[#0e7a3d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0a5c2e] sm:px-5">
              <span className="sm:hidden">Find My Leaks</span>
              <span className="hidden sm:inline">Find My Revenue Leaks →</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero, from Daniel's own landing page design. Text left, dashboard mockup right.
          The zigzag divider under the hero comes from .lf-hero::after in globals.css. */}
      <section className="lf-hero bg-[#f7f5ee]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:pt-14 lg:grid-cols-2">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0a0a0a] sm:text-5xl lg:text-[3.4rem]">
              Your Business Is
              <span className="block">Losing Revenue.</span>
              <span className="block text-[#0e7a3d]">Find Out Where.</span>
            </h1>
            <p className="mt-5 text-lg font-bold leading-snug text-[#0e7a3d]">{APP_WELCOME}</p>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-stone-600">{APP_DESCRIPTION}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#how" className="block min-h-[56px] w-full rounded-full bg-[#0e7a3d] px-8 py-3.5 text-center text-lg font-semibold text-white hover:bg-[#0a5c2e] sm:inline-block sm:w-auto">
                Find My Revenue Leaks →
              </a>
              <a href="#how" className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border border-stone-400 bg-[#fdfcf7] px-7 py-3.5 text-base font-semibold text-[#0a0a0a] hover:border-[#0e7a3d] hover:text-[#0e7a3d] sm:w-auto">
                <span aria-hidden="true">▶</span> See How It Works
              </a>
            </div>
          </div>
          <DashboardMockup />
        </div>
      </section>
      </div>

      {/* The three percentages, exactly like the preview: heading, rings,
          and the three explainer cards that say what each score measures. */}
      <section id="scores">
        <div className="lf-wrap">
          <div className="sec-head">
            <p className="kicker">Your visibility, in numbers</p>
            <h2>Three percentages tell the whole story</h2>
            <p>Not vanity metrics. These are the three questions every future client silently asks, and your audit answers each one with a score out of 100.</p>
          </div>
          <div className="scores-rings">
            <p className="hero-scores-label">Example only, every audit ends with these three numbers</p>
            <div className="score-grid">
              <ExampleRing value={62} label="Found Online" text="Google and AI search can find you, but your website isn't pulling its weight yet." />
              <ExampleRing value={34} label="Convert Audience" text="People watch, but there's no lead magnet or funnel to turn views into booked calls." />
              <ExampleRing value={48} label="New People Discovery" text="Some discovery channels are live. YouTube and TikTok aren't working for you yet." />
            </div>
          </div>
          <div className="score-explain">
            <article className="explain-card">
              <p className="num">1<small> / 3</small></p>
              <h3>Found Online %</h3>
              <p>When a prospect Googles your name or your niche, do you show up, or does a competitor? This score weighs the places search engines and AI answers actually pull from.</p>
              <ul>
                <li>LinkedIn profile live and complete</li>
                <li>A website Google can find and read</li>
                <li>A YouTube channel backing up your name</li>
                <li>Social profiles that confirm you&rsquo;re real</li>
              </ul>
            </article>
            <article className="explain-card">
              <p className="num">2<small> / 3</small></p>
              <h3>Convert Audience %</h3>
              <p>Attention you can&rsquo;t capture is just entertainment. This score measures whether the people already watching you have a clear next step, and whether you keep them.</p>
              <ul>
                <li>A lead magnet that trades value for an email</li>
                <li>A funnel that follows up while you sleep</li>
                <li>A website built to book, not just to look nice</li>
                <li>A LinkedIn profile that ends in a call to action</li>
              </ul>
            </article>
            <article className="explain-card">
              <p className="num">3<small> / 3</small></p>
              <h3>New People Discovery %</h3>
              <p>Your current audience is finite. This score measures how hard the discovery engines, YouTube, TikTok, Instagram, Facebook, X, are working to put you in front of strangers.</p>
              <ul>
                <li>YouTube presence and channel rank</li>
                <li>Short-form video on TikTok</li>
                <li>Instagram reach beyond your followers</li>
                <li>Facebook and X keeping you in the conversation</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* How it works + the audit, exactly like the preview. The real
          wizard lives here now, not on a separate page: name and website
          first, then your socials, then your email last. */}
      <section className="luxury scroll-mt-4" id="how">
        <div className="lf-wrap">
          <div className="luxury-in">
            <hr className="gold-rule" />
            <p className="lux-kicker">How it works</p>
            <h2>Three quiet steps, then the truth about your funnel</h2>
            <p className="lux-lede">You answer one thing at a time, and Leak Finder does the reading.</p>
            <AuditWizard />
            <div className="lux-steps">
              <div className="lux-step">
                <p className="lux-num">One</p>
                <h3>Start with your name and website</h3>
                <p>Then pick the social accounts you actually use for business. You only ever see link boxes for the ones you picked, each with a short note on how to find that link.</p>
              </div>
              <div className="lux-step">
                <p className="lux-num">Two</p>
                <h3>Each profile is read for you</h3>
                <p>Free routes come first: YouTube through its free API, TikTok, Facebook and X on the open web. Bright Data is spent only where free reading is poor, on LinkedIn and Instagram.</p>
              </div>
              <div className="lux-step">
                <p className="lux-num">Three</p>
                <h3>Your email comes last</h3>
                <p>Add your email only when you are ready, and your report opens at once: three scores, every leak by stage, your views and engagement, and how each platform makes money, or does not.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The leak map, exactly like the preview. */}
      <section className="funnel-sec" id="leaks">
        <div className="lf-wrap">
          <div className="sec-head">
            <p className="kicker">The leak map</p>
            <h2>Clients don&rsquo;t vanish. They fall off at a stage.</h2>
            <p>Every gap Leak Finder flags is pinned to the exact stage where you&rsquo;re losing people, so you fix the leak, not the whole boat.</p>
          </div>
          <div className="funnel">
            <div className="fstage"><p className="st">Stage 1</p><h3>Discover</h3><p>They search, scroll or ask AI, and find someone else.</p></div>
            <div className="fstage"><p className="st">Stage 2</p><h3>Follow</h3><p>They find you, but the profile gives them no reason to stay.</p></div>
            <div className="fstage"><p className="st">Stage 3</p><h3>Capture</h3><p>They&rsquo;re interested, but there&rsquo;s no lead magnet to catch them.</p></div>
            <div className="fstage"><p className="st">Stage 4</p><h3>Nurture</h3><p>No funnel, no follow-up, warm leads quietly go cold.</p></div>
            <div className="fstage"><p className="st">Stage 5</p><h3>Book</h3><p>They&rsquo;re ready, but there&rsquo;s no clear way to get on your calendar.</p></div>
            <div className="fstage"><p className="st">Stage 6</p><h3>Buy</h3><p>No proof, no testimonials, they choose the safer-looking coach.</p></div>
          </div>
        </div>
      </section>

      {/* Reviews, Daniel's 6 real client reviews, exactly like the preview. */}
      <section id="reviews">
        <div className="lf-wrap">
          <div className="sec-head">
            <p className="kicker">Reviews</p>
            <h2>What coaches say</h2>
            <p>Real words from clients who have run Leak Finder.</p>
          </div>
          <ReviewsSlider />
        </div>
      </section>

      {/* Closing CTA banner, exactly like the preview. */}
      <section className="cta-sec">
        <div className="lf-wrap">
          <div className="cta-banner">
            <div className="cta-text">
              <h2>Every Missed Opportunity Has a Cost.</h2>
              <p>Find the gaps in your business before they cost you another opportunity.</p>
              <a href="#how" className="mt-7 block min-h-[56px] w-full rounded-full bg-[#0e7a3d] px-8 py-3.5 text-center text-lg font-semibold text-white hover:bg-[#0a5c2e] sm:inline-block sm:w-auto">
                Find My Revenue Leaks →
              </a>
            </div>
            <svg className="cta-chart" width="240" height="170" viewBox="0 0 240 170" aria-hidden="true">
              <defs>
                <linearGradient id="barGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#0e7c3f" />
                  <stop offset="1" stopColor="#4cb97a" />
                </linearGradient>
              </defs>
              <rect x="18" y="128" width="26" height="30" rx="3" fill="url(#barGrad)" opacity=".55" />
              <rect x="62" y="112" width="26" height="46" rx="3" fill="url(#barGrad)" opacity=".7" />
              <rect x="106" y="92" width="26" height="66" rx="3" fill="url(#barGrad)" opacity=".85" />
              <rect x="150" y="66" width="26" height="92" rx="3" fill="url(#barGrad)" />
              <rect x="194" y="38" width="26" height="120" rx="3" fill="url(#barGrad)" />
              <path d="M14 122 C70 108 120 84 168 52 C188 39 204 28 222 16" fill="none" stroke="#4cb97a" strokeWidth="4" strokeLinecap="round" />
              <path d="M205 11 L224 12 L221 31" fill="none" stroke="#4cb97a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </section>

      {/* Footer, exactly like the preview: name left, site right. */}
      <footer className="lf-footer">
        <div className="lf-wrap">
          <span>
            <strong>Leak Finder</strong> by Momodu Daniel
          </span>
          <span>
            <a href={EXPERT.WEBSITE} target="_blank" rel="noopener noreferrer" className="text-[#0e7a3d] hover:underline">
              danielfemi.com
            </a>
          </span>
        </div>
      </footer>
    </main>
  );
}
