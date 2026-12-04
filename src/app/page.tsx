"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE, APP_WELCOME, EXPERT, LOGO_TAGLINE } from "@/config";
import { emptyForm, type AuditFormInput } from "@/lib/types";

const FORM_STORAGE_KEY = "leak-finder-form";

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

/** Small example ring, labelled as an example, from a typical audit. Light card, warm off white. */
function ExampleRing({ value, label, hint }: { value: number; label: string; hint: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="rounded-2xl border border-[#0e7a3d]/15 bg-[#fdfcf7] p-5 text-center shadow-sm">
      <svg width="96" height="96" viewBox="0 0 96 96" className="mx-auto" role="img" aria-label={`${label}: ${value}%`}>
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(14,122,61,0.15)" strokeWidth="8" />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="#0e7a3d"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          transform="rotate(-90 48 48)"
        />
        <text x="48" y="53" textAnchor="middle" fontSize="20" fontWeight="700" className="fill-[#0a0a0a]">
          {value}%
        </text>
      </svg>
      <h3 className="mt-3 font-bold text-[#0a0a0a]">{label}</h3>
      <p className="text-xs text-stone-500">{hint}</p>
    </div>
  );
}

/** Gold zigzag divider under the hero, like the preview. */
function ZigzagDivider() {
  const w = 1200;
  const h = 16;
  const step = 40;
  let d = `M0 ${h}`;
  for (let x = 0; x <= w; x += step) {
    d += ` L${x} ${x % (step * 2) === 0 ? 0 : h}`;
  }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="block h-4 w-full">
      <path d={d} fill="none" stroke="#d4a017" strokeWidth="2" />
    </svg>
  );
}

/** Thin gold gradient line between sections, like the preview. */
function GoldDivider() {
  return (
    <div aria-hidden="true" className="relative h-[2px] w-full bg-gradient-to-r from-transparent via-[#d4a017]/70 to-transparent" />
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
      {/* Large soft green blob behind the mockup, like the design */}
      <div
        aria-hidden="true"
        className="lf-blob absolute -right-6 -top-8 h-64 w-64 bg-[#0e7a3d] opacity-90 sm:h-80 sm:w-80"
        style={{ borderRadius: "58% 42% 55% 45% / 52% 60% 40% 48%" }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-10 -left-4 h-40 w-40 bg-[#0e7a3d]/30 blur-2xl"
        style={{ borderRadius: "50%" }}
      />
      <div className="lf-mockup relative flex overflow-hidden rounded-2xl border border-stone-200 bg-[#fdfcf7] text-left shadow-2xl">
        {/* Dark green sidebar */}
        <div className="w-32 shrink-0 bg-[#062e1a] px-3 py-4 text-white sm:w-40">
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

/** Reviews slider, fast, auto-advances every 3 seconds, loops, swipeable on mobile. */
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
  const review = REVIEWS[index];

  return (
    <div
      className="relative"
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
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] px-6 py-10 text-center sm:px-12">
        <span className="font-serif text-5xl leading-none text-[#d4a017]" aria-hidden="true">
          &ldquo;
        </span>
        <blockquote className="mx-auto -mt-3 max-w-2xl font-serif text-xl leading-relaxed text-[#f5f1e8] sm:text-2xl">
          {review.quote}
        </blockquote>
        <p className="mt-6 font-bold text-[#f5f1e8]">{review.name}</p>
        <p className="mt-1 text-sm text-stone-400">{review.role}</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-stone-500">
          Review {index + 1} of {REVIEWS.length}
        </p>
      </div>
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous review"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/20 text-[#f5f1e8] hover:border-[#d4a017] hover:text-[#d4a017]"
        >
          ←
        </button>
        <div className="flex gap-2" role="tablist" aria-label="Reviews">
          {REVIEWS.map((r, i) => (
            <button
              key={r.name}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Review ${i + 1}, ${r.name}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-[#d4a017]" : "w-2.5 bg-white/25 hover:bg-white/50"}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next review"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/20 text-[#f5f1e8] hover:border-[#d4a017] hover:text-[#d4a017]"
        >
          →
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [websiteStatus, setWebsiteStatus] = useState<"link" | "dont-have">("dont-have");

  // Prefill from a previous visit, so a returning visitor never retypes.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(FORM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AuditFormInput>;
        if (parsed.name) setName(parsed.name);
        if (parsed.websiteUrl) setWebsiteUrl(parsed.websiteUrl);
        if (parsed.websiteStatus) setWebsiteStatus(parsed.websiteStatus);
      }
    } catch {
      // Corrupt storage, start fresh.
    }
  }, []);

  const canStart = name.trim().length > 1 && (websiteStatus === "dont-have" || websiteUrl.trim().length > 5);

  /** Start the audit right here, carry name and website over to /audit, no retyping. */
  function startAudit() {
    if (!canStart) return;
    try {
      const raw = sessionStorage.getItem(FORM_STORAGE_KEY);
      const base = raw ? ({ ...emptyForm(), ...JSON.parse(raw) } as AuditFormInput) : emptyForm();
      const merged: AuditFormInput = {
        ...base,
        name: name.trim(),
        websiteUrl: websiteStatus === "dont-have" ? "" : websiteUrl.trim(),
        websiteStatus,
      };
      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Storage unavailable, the audit page still opens, fields just start empty.
    }
    router.push("/audit");
  }

  return (
    <main className="bg-[#f7f5ee] text-[#0a0a0a]">
      {/* Header and hero are one continuous premium band (.lf-hero-band):
          Dark, deep green into black; Light, the same warm off white. */}
      <div className="lf-hero-band">
      {/* Header, real logo, nav from Daniel's design */}
      <header className="border-b border-stone-200/70 bg-[#f7f5ee]">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-3 justify-self-start">
            <Logo className="h-12 w-12" />
            <span className="leading-tight">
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
              <a href="#features" className="hover:text-[#0e7a3d]">Features</a>
            </nav>
            <a href="#start-audit" className="min-h-[44px] rounded-full bg-[#0e7a3d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a5c2e]">
              Find My Revenue Leaks →
            </a>
          </div>
        </div>
      </header>

      {/* Hero, from Daniel's own landing page design. Text left, dashboard mockup right. */}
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
              <a href="#start-audit" className="min-h-[56px] rounded-full bg-[#0e7a3d] px-8 py-3.5 text-lg font-semibold text-white hover:bg-[#0a5c2e]">
                Find My Revenue Leaks →
              </a>
              <a href="#how" className="flex min-h-[56px] items-center gap-2 rounded-full border border-stone-400 bg-[#fdfcf7] px-7 py-3.5 text-base font-semibold text-[#0a0a0a] hover:border-[#0e7a3d] hover:text-[#0e7a3d]">
                <span aria-hidden="true">▶</span> See How It Works
              </a>
            </div>
          </div>
          <DashboardMockup />
        </div>
      </section>
      </div>

      {/* Gold zigzag edge under the hero, like the preview */}
      <ZigzagDivider />

      {/* The three percentages, example, clearly labelled, kept on the page under the hero */}
      <section className="lf-band-scores lf-dots">
        <div className="mx-auto max-w-6xl px-4 pb-14">
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            Example, what a typical executive coach sees
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <ExampleRing value={62} label="% Found Online" hint="How findable you are on Google and the like" />
            <ExampleRing value={41} label="% Converts Audience" hint="How well visitors turn into leads and bookings" />
            <ExampleRing value={55} label="% Found by New People" hint="How often new people discover you" />
          </div>
          <p className="mt-3 text-xs text-stone-500">
            These are example numbers from a typical audit. Your report shows your own three percentages, worked out from your profile, website and funnel.
          </p>
        </div>
      </section>

      {/* Luxury section, deep green flowing into black, the audit form lives here.
          Decorative shapes behind the form, so the band never reads empty. */}
      <section id="start-audit" className="lf-dark lf-band-form lf-form-edge relative scroll-mt-4 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(14,122,61,0.5),rgba(212,160,23,0.28)_55%,transparent_70%)] blur-2xl" />
          <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-[#d4a017]/25 blur-3xl" />
          <div className="absolute -right-10 bottom-24 h-72 w-72 rounded-full bg-[#0e7a3d]/20 blur-3xl" />
          <div className="absolute right-[5%] top-10 h-56 w-56 rounded-full border-2 border-[#d4a017]/40" />
          <div className="absolute bottom-16 left-[4%] h-28 w-28 rounded-full border border-[#0e7a3d]/40" />
          <div
            className="absolute left-[8%] top-1/3 h-44 w-44 opacity-70"
            style={{
              backgroundImage: "radial-gradient(rgba(14,122,61,0.28) 1.5px, transparent 1.5px)",
              backgroundSize: "22px 22px",
            }}
          />
          <div
            className="absolute bottom-10 right-[14%] h-28 w-28 opacity-60"
            style={{
              backgroundImage: "radial-gradient(rgba(212,160,23,0.35) 1.5px, transparent 1.5px)",
              backgroundSize: "18px 18px",
            }}
          />
        </div>
        <GoldDivider />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:py-24">
          <span className="mx-auto block h-px w-16 bg-[#d4a017]" aria-hidden="true" />
          <p className="mt-8 font-serif text-3xl leading-snug text-[#f5f1e8] sm:text-4xl">
            Quiet work. Serious results.
          </p>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-stone-300">
            Leak Finder was built for coaches who sell quietly and well. No noise, no gimmicks.
            Just a clear picture of where your next clients are slipping away, and what to fix first.
          </p>
          <span className="mx-auto mt-8 block h-px w-16 bg-[#d4a017]" aria-hidden="true" />

          {/* The audit form, a clean light card on the dark band, visible by default.
              Framed like the preview: dashed gold outline, diamond accents, gold top strip. */}
          <div className="relative mx-auto mt-10 max-w-xl rounded-3xl bg-[#fdfcf7] p-6 text-left shadow-2xl sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute -inset-3 rounded-[2rem] border border-dashed border-[#d4a017]/60 sm:-inset-4" />
            <span aria-hidden="true" className="absolute -left-3 -top-3 h-4 w-4 rotate-45 bg-[#d4a017]" />
            <span aria-hidden="true" className="absolute -right-3 -top-3 h-4 w-4 rotate-45 bg-[#d4a017]" />
            <span aria-hidden="true" className="absolute -bottom-3 -left-3 h-4 w-4 rotate-45 bg-[#0e7a3d]" />
            <span aria-hidden="true" className="absolute -bottom-3 -right-3 h-4 w-4 rotate-45 bg-[#0e7a3d]" />
            <div aria-hidden="true" className="absolute left-10 right-10 top-0 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#d4a017] via-[#e9c15a] to-[#0e7a3d]" />
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0e7a3d]">Start your free audit</p>
            <h2 className="mt-2 text-2xl font-bold text-[#0a0a0a]">Your name and website</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Add your name first, then your website. That is where warm traffic lands. No email yet, that comes last.
            </p>
            <label className="mt-6 block text-sm font-semibold text-[#0a0a0a]">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sarah Johnson"
                autoComplete="name"
                className="mt-1 min-h-[52px] w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base font-normal text-[#0a0a0a] placeholder:text-stone-400 focus:border-[#0e7a3d] focus:outline-none focus:ring-2 focus:ring-[#0e7a3d]/20"
              />
            </label>
            <label className="mt-4 block text-sm font-semibold text-[#0a0a0a]">
              Your website
              <input
                value={websiteUrl}
                disabled={websiteStatus === "dont-have"}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  if (e.target.value.trim()) setWebsiteStatus("link");
                }}
                placeholder="https://yourwebsite.com"
                inputMode="url"
                className={`mt-1 min-h-[52px] w-full rounded-xl border px-4 py-3 text-base font-normal placeholder:text-stone-400 focus:border-[#0e7a3d] focus:outline-none focus:ring-2 focus:ring-[#0e7a3d]/20 ${
                  websiteStatus === "dont-have"
                    ? "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400"
                    : "border-stone-300 bg-white text-[#0a0a0a]"
                }`}
              />
            </label>
            <button
              type="button"
              onClick={() => setWebsiteStatus(websiteStatus === "dont-have" ? "link" : "dont-have")}
              className={`mt-3 min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${
                websiteStatus === "dont-have" ? "bg-[#0e7a3d] text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {websiteStatus === "dont-have" ? "✓ I don’t have a website" : "I don’t have a website"}
            </button>
            <button
              type="button"
              onClick={startAudit}
              disabled={!canStart}
              className="mt-5 min-h-[56px] w-full rounded-full bg-[#0e7a3d] px-6 py-3 text-lg font-semibold text-white hover:bg-[#0a5c2e] disabled:opacity-40"
            >
              Start my audit →
            </button>
            {!canStart ? (
              <p className="mt-3 text-center text-sm font-medium text-[#0e7a3d]">Add your name, and your website, or tap “I don’t have a website”.</p>
            ) : (
              <p className="mt-3 text-center text-xs text-stone-500">Next, pick the social accounts you use for business. Your email comes last.</p>
            )}
          </div>

          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-stone-400">
            {LOGO_TAGLINE}
          </p>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="lf-dark lf-band-how">
        <GoldDivider />
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold text-[#f5f1e8]">How it works</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              { n: "1", t: "Your name and website, then your socials", d: "Add your name and website first, right here on this page. Then tap the social accounts you use for business, we only ask for links to the ones you pick, and we show you how to get each link." },
              { n: "2", t: "We read your live profiles", d: "We fetch your public LinkedIn profile and check your website and funnel, headline, About, proof, booking link, email capture, views and how you make money. Free first, no login." },
              { n: "3", t: "Add your email, get your leak report", d: "Your email is the last thing you add. Then you see a score out of 100, your three visibility percentages, a funnel view from Discover to Buy, every missing piece listed, and what you stand to gain when each one is fixed." },
            ].map((s) => (
              <article key={s.n} className="rounded-2xl border border-white/10 bg-white/[0.05] p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d4a017] font-bold text-[#0a0a0a]">{s.n}</span>
                <h3 className="mt-4 font-bold text-[#f5f1e8]">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{s.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* What you get */}
      <section id="features" className="lf-dark lf-band-features scroll-mt-4">
        <GoldDivider />
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold text-[#f5f1e8]">What your report shows you</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              "Where clients fall off: Discover, Follow, Capture, Nurture, Book or Buy",
              "Three percentages: how findable you are online, how well you convert, and how often new people find you",
              "Your YouTube rank: subscribers, views, videos and how recently you posted",
              "Views and engagement per platform, and how you make money (or don’t) on each one",
              "What you don’t have but need, on your profile and on your website",
              "What you stand to gain when each leak is fixed, in plain English",
              "A direct way to message an expert and get help fixing it",
            ].map((t) => (
              <li key={t} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.05] p-4 text-sm text-stone-200">
                <span className="font-bold text-[#d4a017]">✓</span> {t}
              </li>
            ))}
          </ul>
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.05] p-6 sm:flex sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#f5f1e8]">Ready to see your leaks?</h3>
              <p className="mt-1 text-sm text-stone-300">Start with your name and website, above. Your email is needed at the end, to see your results.</p>
            </div>
            <a href="#start-audit" className="mt-4 inline-block min-h-[52px] rounded-full bg-[#d4a017] px-6 py-3 font-semibold text-[#0a0a0a] hover:bg-[#e9c15a] sm:mt-0">
              Start my free audit
            </a>
          </div>
        </div>
      </section>

      {/* Reviews, Daniel's 6 real client reviews, fast slider */}
      <section className="lf-dark lf-band-reviews relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#d4a017]/15 blur-3xl" />
        <GoldDivider />
        <div className="relative mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold text-[#f5f1e8]">What coaches say</h2>
          <p className="mt-2 text-sm text-stone-300">
            Real reviews from coaches who have run Leak Finder.
          </p>
          <div className="mt-6">
            <ReviewsSlider />
          </div>
        </div>
      </section>

      {/* Footer banner, from Daniel's own design: dark green to black gradient, bar chart with upward arrow */}
      <section className="bg-[#f7f5ee] px-4 pb-6 pt-4">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a5c2e] via-[#062e1a] to-black px-6 py-12 sm:px-12">
          <div className="relative z-10 max-w-xl">
            <h2 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">Every Missed Opportunity Has a Cost.</h2>
            <p className="mt-3 text-lg leading-relaxed text-stone-200">
              Find the gaps before they cost you another opportunity.
            </p>
            <a href="#start-audit" className="mt-6 inline-block min-h-[56px] rounded-full bg-[#0e7a3d] px-8 py-3.5 text-lg font-semibold text-white hover:bg-[#22c55e]">
              Find My Revenue Leaks →
            </a>
          </div>
          {/* Green bar chart with upward arrow */}
          <svg
            className="pointer-events-none absolute -bottom-2 right-4 h-40 w-48 opacity-90 sm:h-52 sm:w-64"
            viewBox="0 0 260 180"
            aria-hidden="true"
          >
            <rect x="20" y="130" width="28" height="40" rx="4" fill="#0e7a3d" />
            <rect x="62" y="105" width="28" height="65" rx="4" fill="#16a34a" />
            <rect x="104" y="80" width="28" height="90" rx="4" fill="#22c55e" />
            <rect x="146" y="55" width="28" height="115" rx="4" fill="#4ade80" />
            <rect x="188" y="30" width="28" height="140" rx="4" fill="#86efac" />
            <path d="M15 125 L70 95 L120 70 L175 45 L235 12" fill="none" stroke="#86efac" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M215 10 L238 10 L238 32" fill="none" stroke="#86efac" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </section>

      {/* Small footer line, Daniel's real links, kept short */}
      <footer className="bg-[#f7f5ee] pb-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="font-bold text-[#0a0a0a]">
            {APP_NAME} <span className="font-semibold text-stone-500">, {LOGO_TAGLINE}</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold">
            <a href={EXPERT.WEBSITE} target="_blank" rel="noopener noreferrer" className="text-[#0e7a3d] hover:underline">
              danielfemi.com
            </a>
            <a href={`mailto:${EXPERT.EMAIL}`} className="text-stone-600 hover:text-[#0e7a3d]">
              Email
            </a>
            <a href={EXPERT.LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="text-stone-600 hover:text-[#0e7a3d]">
              LinkedIn
            </a>
            <a href={EXPERT.CALENDLY_URL} target="_blank" rel="noopener noreferrer" className="text-stone-600 hover:text-[#0e7a3d]">
              Book a call
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
