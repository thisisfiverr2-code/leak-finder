"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import { APP_NAME, EXPERT, LOGO_TAGLINE } from "@/config";
import type { AuditResult } from "@/lib/types";
import Funnel from "@/components/Funnel";
import ExpertModal from "@/components/ExpertModal";

export default function ResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<AuditResult | null>(null);
  const [showExpert, setShowExpert] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("coach-audit-result");
    if (!raw) {
      router.replace("/audit");
      return;
    }
    try {
      setResult(JSON.parse(raw) as AuditResult);
    } catch {
      router.replace("/audit");
    }
  }, [router]);

  if (!result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading your report…</p>
      </main>
    );
  }

  const scoreColour = result.score >= 70 ? "text-emerald-600" : result.score >= 40 ? "text-amber-600" : "text-red-600";
  const priorityOrder = { high: 0, medium: 1, low: 2 } as const;
  const gaps = [...result.gaps].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return (
    <main className="min-h-screen bg-white pb-16">
      <header className="lf-header border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-4xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 justify-self-start">
            <Logo className="h-10 w-10" />
            <span className="leading-tight">
              <span className="block font-bold text-slate-900">{APP_NAME}</span>
              <span className="block text-[10px] font-semibold tracking-widest text-slate-500">{LOGO_TAGLINE}</span>
            </span>
          </Link>
          <div className="flex items-center justify-center">
            <ThemeToggle />
          </div>
          <div className="flex items-center justify-end">
            <Link href="/audit" className="min-h-[44px] rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white">Run another audit</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Score, clean white card, real logo, no dark block */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-green-700">Your leak report</p>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 border-amber-500">
              <span className={`text-4xl font-bold ${result.score >= 70 ? "text-emerald-600" : result.score >= 40 ? "text-amber-600" : "text-red-600"}`}>{result.score}</span>
              <span className="text-xs text-slate-500">/ 100</span>
            </div>
            <div className="max-w-xl">
              <h1 className="text-2xl font-bold text-slate-900">Here’s where your clients are falling off</h1>
              <p className="mt-2 text-slate-600">{result.summary}</p>
              <p className="mt-3 flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-800">Found Online: <strong>{result.visibility.foundOnline}%</strong></span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-800">Converts Audience: <strong>{result.visibility.convertsAudience}%</strong></span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-800">Found by New People: <strong>{result.visibility.foundByNew}%</strong></span>
              </p>
              {!result.profileFetched ? (
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  Note: we could not read your LinkedIn profile automatically, so this score is based on your answers. Make your profile public for a fuller check next time.
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Online visibility, 3 percentages */}
        <section className="mt-8">
          <h2 className="text-xl font-bold text-navy-900">How visible are you online?</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              { label: "% Found Online", value: result.visibility.foundOnline, note: result.visibility.foundOnlineNote, hint: "How findable you are on Google and the like" },
              { label: "% Converts Audience", value: result.visibility.convertsAudience, note: result.visibility.convertsAudienceNote, hint: "How well visitors turn into leads and bookings" },
              { label: "% Found by New People", value: result.visibility.foundByNew, note: result.visibility.foundByNewNote, hint: "How well new people discover you" },
            ].map((v) => {
              const colour = v.value >= 70 ? "text-emerald-600" : v.value >= 40 ? "text-amber-600" : "text-red-600";
              const bar = v.value >= 70 ? "bg-emerald-500" : v.value >= 40 ? "bg-amber-500" : "bg-red-500";
              const ring = v.value >= 70 ? "border-emerald-500" : v.value >= 40 ? "border-amber-500" : "border-red-500";
              return (
                <article key={v.label} className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
                  <div className={`mx-auto flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 ${ring}`}>
                    <span className={`text-3xl font-bold ${colour}`}>{v.value}%</span>
                  </div>
                  <h3 className="mt-3 font-bold text-navy-900">{v.label}</h3>
                  <p className="text-xs text-slate-500">{v.hint}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full ${bar}`} style={{ width: `${v.value}%` }} />
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{v.note}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* YouTube rank, Daniel's video selling point */}
        {result.youtube ? (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-bold text-navy-900">Your YouTube rank</h2>
            <p className="mt-1 text-sm text-slate-600">{result.youtube.rankLabel}, {result.youtube.note}</p>
            {result.youtube.fetched ? (
              <>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Subscribers</span><strong>{result.youtube.subscriberCount?.toLocaleString() ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Total views</span><strong>{result.youtube.viewCount?.toLocaleString() ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Avg views / video</span><strong>{result.youtube.avgViewsPerVideo?.toLocaleString() ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Videos</span><strong>{result.youtube.videoCount ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Last upload</span><strong>{result.youtube.daysSinceLastUpload === undefined ? "-" : `${result.youtube.daysSinceLastUpload} day(s) ago`}</strong></div>
              </div>
              {result.youtube.youtubeMonetisationFound && result.youtube.youtubeMonetisationFound.length > 0 ? (
                <p className="mt-3 text-sm text-slate-700"><strong>YouTube money found:</strong> {result.youtube.youtubeMonetisationFound.join(", ")}</p>
              ) : null}
              {result.youtube.yppEligibleProxy !== undefined ? (
                <p className="mt-1 text-sm text-slate-700">
                  Partner Programme: <strong>{result.youtube.yppEligibleProxy ? "At the 1,000-subscriber threshold" : "Not yet, under 1,000 subscribers"}</strong>
                  {result.youtube.youtubeMonetisationMissing && result.youtube.youtubeMonetisationMissing.length > 0 ? `, still missing: ${result.youtube.youtubeMonetisationMissing.join(", ")}` : ""}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-slate-500">
                Source: {result.youtube.source === "youtube-api" ? "YouTube Data API, free, no paid credits used" : result.youtube.source === "brightdata" ? "Bright Data, fallback only, used because the free YouTube API and public web could not read this channel" : "Public web, free, no paid credits used"}
              </p>
              </>
            ) : null}
            {result.youtube.recentVideoTitles && result.youtube.recentVideoTitles.length > 0 ? (
              <p className="mt-3 text-sm text-slate-700"><strong>Recent videos:</strong> {result.youtube.recentVideoTitles.join(" · ")}</p>
            ) : null}
            <p className="mt-3 text-sm text-emerald-800">
              Daniel makes AI videos and manages YouTube videos and video editing, ask him about turning this channel into booked calls.
            </p>
            {result.youtubeChecks && result.youtubeChecks.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm">
                {result.youtubeChecks.map((c) => (
                  <li key={c.label} className="flex gap-2"><span className={c.passed ? "text-emerald-600" : c.passed === null ? "text-amber-600" : "text-red-600"}>{c.passed ? "✓" : c.passed === null ? "•" : "✕"}</span><span><strong>{c.label}</strong><span className="block text-slate-500">{c.note}</span></span></li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {/* Views & engagement, per platform */}
        {result.platformViews && result.platformViews.length > 0 ? (
          <section className="mt-8">
            <h2 className="text-xl font-bold text-navy-900">Views &amp; engagement, per platform</h2>
            <p className="mt-1 text-sm text-slate-600">
              Free first, no login: TikTok, Facebook and X are read from the public web, YouTube from
              the free YouTube Data API. Bright Data is used only where free viewing is poor
              (LinkedIn, Instagram) or as a fallback when the free read fails, each card shows its
              source, so you can see no paid credits were wasted. A dash means the source did not
              return that number, so we did not guess it.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {result.platformViews.map((v) => (
                <article key={v.platform} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-navy-900">{v.label}</h3>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${v.fetched ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {v.fetched ? `Read via ${v.source === "youtube-api" ? "YouTube API (free)" : v.source === "brightdata" ? (v.platform === "instagram" || v.platform === "linkedin" ? "Bright Data" : "Bright Data (fallback, free web failed)") : v.source === "public-web" ? "Public web (free)" : "Form answers"}` : "Could not be read automatically"}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Followers</span><strong>{v.followers?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Posts / videos</span><strong>{v.postsCount?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Total views</span><strong>{v.totalViews?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Avg views / video</span><strong>{v.avgViewsPerVideo?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Avg likes / post</span><strong>{v.avgLikesPerPost?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Avg comments / post</span><strong>{v.avgCommentsPerPost?.toLocaleString() ?? "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Engagement rate</span><strong>{v.engagementRate !== undefined ? `${v.engagementRate}%` : "-"}</strong></div>
                    <div className="rounded-lg bg-slate-50 p-2"><span className="block text-xs text-slate-500">Last post</span><strong>{v.lastPostDaysAgo === undefined ? "-" : v.lastPostDaysAgo === 0 ? "Today" : `${v.lastPostDaysAgo} day(s) ago`}</strong></div>
                  </div>
                  {v.reelsCount !== undefined ? <p className="mt-2 text-sm text-slate-600">Reels: <strong>{v.reelsCount}</strong></p> : null}
                  {v.postsPerMonth !== undefined ? <p className="mt-1 text-sm text-slate-600">Posts in the last 30 days: <strong>{v.postsPerMonth}</strong></p> : null}
                  {v.followersRange && v.followers === undefined ? <p className="mt-1 text-sm text-slate-600">Followers (you told us): <strong>{v.followersRange}</strong></p> : null}
                  {v.avgViewsRange && v.avgViewsPerVideo === undefined ? <p className="mt-1 text-sm text-slate-600">Typical views / likes per post (you told us): <strong>{v.avgViewsRange}</strong></p> : null}
                  {v.watchHours !== undefined ? <p className="mt-1 text-sm text-slate-600">Watch hours in the last 12 months: <strong>{v.watchHours.toLocaleString()}</strong></p> : null}
                  <p className="mt-2 text-xs text-slate-500">{v.note}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* How they make money (or don't), per platform */}
        {result.monetisation && result.monetisation.length > 0 ? (
          <section className="mt-8">
            <h2 className="text-xl font-bold text-navy-900">How they make money (or don&rsquo;t)</h2>
            <p className="mt-1 text-sm text-slate-600">
              Checked in each bio, About, description, links and posts for any method to monetise,               booking link, lead magnet, email funnel, paid offer, shop, link-in-bio, affiliate / sponsor.
            </p>
            <div className="mt-4 space-y-4">
              {result.monetisation.map((m) => (
                <article key={m.platform} className={`rounded-2xl border p-5 ${m.hasAny ? "border-slate-200 bg-white" : "border-red-200 bg-red-50"}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-navy-900">{m.platform}</h3>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${m.hasAny ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                      {m.hasAny ? "Has a way to earn" : "No way to make money yet"}
                    </span>
                    <span className="text-xs text-slate-500">
                      {m.confidence === "live" ? "Checked live" : m.confidence === "answers-only" ? "Based on your answers" : "Profile could not be read"}
                    </span>
                  </div>
                  {m.methodsFound.length > 0 ? (
                    <p className="mt-3 text-sm"><strong className="text-emerald-800">Found:</strong>{" "}
                      {m.methodsFound.map((f) => (
                        <span key={f} className="mr-1 mt-1 inline-block rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">{f}</span>
                      ))}
                    </p>
                  ) : null}
                  {m.methodsMissing.length > 0 ? (
                    <p className="mt-2 text-sm"><strong className="text-slate-700">Missing:</strong>{" "}
                      {m.methodsMissing.map((f) => (
                        <span key={f} className="mr-1 mt-1 inline-block rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{f}</span>
                      ))}
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm text-slate-700"><strong>Top gap:</strong> {m.topGap}</p>
                  <p className="mt-1 text-xs text-slate-500">{m.note}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* Unused channels, "Not using this for work", NOT leaks */}
        {result.unusedOpportunities && result.unusedOpportunities.length > 0 ? (
          <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-bold text-amber-900">Channels you marked “Not using this for work”</h2>
            <p className="mt-1 text-sm text-amber-800">These are not counted as leaks, just opportunities you are leaving on the table.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-900">
              {result.unusedOpportunities.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Funnel */}
        <section className="mt-8">
          <h2 className="text-xl font-bold text-navy-900">Your funnel, Discover to Buy</h2>
          <div className="mt-4"><Funnel stages={result.stageScores} /></div>
        </section>

        {/* Gaps */}
        <section className="mt-8">
          <h2 className="text-xl font-bold text-navy-900">
            What you don’t have but need {gaps.length ? `(${gaps.length})` : ""}
          </h2>
          {gaps.length === 0 ? (
            <p className="mt-4 rounded-xl bg-emerald-50 p-5 text-emerald-800">No major leaks found, your profile, website and funnel are covering the basics.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {gaps.map((g) => (
                <article key={g.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${g.priority === "high" ? "bg-red-100 text-red-800" : g.priority === "medium" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>
                      {g.priority === "high" ? "Fix first" : g.priority === "medium" ? "Fix soon" : "Nice to have"}
                    </span>
                    <span className="rounded-full bg-navy-100 px-3 py-1 text-xs font-semibold text-navy-800">{g.stage}</span>
                    <span className="text-xs text-slate-500">{g.area}</span>
                  </div>
                  <h3 className="mt-3 font-bold text-navy-900">{g.title}</h3>
                  <p className="mt-2 text-sm text-slate-700"><strong>Where clients fall off:</strong> {g.whereClientsFallOff}</p>
                  <p className="mt-1 text-sm text-slate-700"><strong>What you need:</strong> {g.whatTheyNeed}</p>
                  <p className="mt-1 text-sm text-emerald-800"><strong>What you stand to gain:</strong> {g.whatTheyGain}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Profile vs Website */}
        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-navy-900">On your profile</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {result.profileChecks.map((c) => (
                <li key={c.label} className="flex gap-2"><span className={c.passed ? "text-emerald-600" : "text-red-600"}>{c.passed ? "✓" : "✕"}</span><span><strong>{c.label}</strong><span className="block text-slate-500">{c.note}</span></span></li>
              ))}
            </ul>
            {result.profile?.headline ? <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><strong>Headline we found:</strong> “{result.profile.headline}”</p> : null}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-navy-900">On your website</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {result.websiteChecks.map((c) => (
                <li key={c.label} className="flex gap-2"><span className={c.passed ? "text-emerald-600" : "text-red-600"}>{c.passed ? "✓" : "✕"}</span><span><strong>{c.label}</strong><span className="block text-slate-500">{c.note}</span></span></li>
              ))}
            </ul>
          </div>
        </section>

        {/* Expert CTA */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">Want help fixing these leaks?</h2>
          <p className="mx-auto mt-2 max-w-xl text-slate-600">
            {EXPERT.name} helps executive coaches turn LinkedIn attention into booked calls, with the system behind this audit.
            Pick how you’d like to get in touch.
          </p>
          <button onClick={() => setShowExpert(true)} className="mt-5 min-h-[52px] rounded-full bg-green-700 px-8 py-3 font-semibold text-white hover:bg-green-600">
            Message an Expert
          </button>
          <p className="mt-3 text-xs text-slate-500">LinkedIn · Email · Book a call, you choose.</p>
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Score: <span className={scoreColour}>{result.score}/100</span> · This report shows what is missing and what fixing it can do, it does not promise a guaranteed number of clients.
        </p>
      </div>

      {showExpert ? <ExpertModal onClose={() => setShowExpert(false)} /> : null}
    </main>
  );
}
