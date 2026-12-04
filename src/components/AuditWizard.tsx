"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FOLLOWER_RANGES,
  MONEY_METHODS,
  REVENUE_RANGES,
  SOCIAL_PLATFORMS,
  VIEW_RANGES,
  YOUTUBE_MONEY_EXTRA,
  type SocialKey,
} from "@/config";
import { emptyForm, type AuditFormInput, type SocialStatus, type YouTubeRank } from "@/lib/types";

type ApiAuditResponse = {
  result?: unknown;
  profileFetched?: boolean;
  needsScreenshot?: boolean;
  savedToSheet?: boolean;
  error?: string;
};

/**
 * New flow (Daniel's edit, Dec 2026):
 *  1. Your name + your website, no email here.
 *  2. Pick your business socials, tap-to-select cards, multi-select.
 *  3. One link page ONLY for each social you picked, in the order you
 *     picked them, each with a short "How to get this link" note, the
 *     platform's views/engagement + monetisation questions, and
 *     Not using / Don't have with Undo.
 *  4. Lead magnets & funnels, then Quick checks.
 *  5. Email LAST, "Where should we send your results?", required
 *     to see the results.
 * One question per screen, big tap targets, sticky Next button at the
 * bottom, progress bar. Form state persists in sessionStorage.
 */
type StepDef = { key: string; label: string };

function buildSteps(form: AuditFormInput): StepDef[] {
  const steps: StepDef[] = [
    { key: "details", label: "Your name & website" },
    { key: "picker", label: "Your business socials" },
  ];
  for (const k of form.pickedSocials) {
    const p = SOCIAL_PLATFORMS.find((x) => x.key === k)!;
    steps.push({ key: `social:${k}`, label: p.label });
  }
  steps.push({ key: "magnets", label: "Lead magnets & funnels" });
  steps.push({ key: "checks", label: "Quick checks" });
  steps.push({ key: "email", label: "Your email" });
  return steps;
}

const FORM_STORAGE_KEY = "leak-finder-form";

function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onChange(true)} className={`min-h-[48px] rounded-full px-5 py-2 text-sm font-semibold ${value === true ? "bg-green-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>Yes</button>
        <button type="button" onClick={() => onChange(false)} className={`min-h-[48px] rounded-full px-5 py-2 text-sm font-semibold ${value === false ? "bg-green-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>No</button>
        <button type="button" onClick={() => onChange(null)} className={`min-h-[48px] rounded-full px-5 py-2 text-sm font-semibold ${value === null ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>Not sure</button>
      </div>
    </div>
  );
}

/** Sticky bottom bar, one question per screen, Next always in reach on mobile. */
function NavButtons({
  onBack,
  onNext,
  nextLabel = "Continue →",
  nextDisabled = false,
  nextClassName = "bg-green-700 text-white hover:bg-green-600",
}: {
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  nextClassName?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-slate-200 bg-white px-4 py-3">
      <div className="mx-auto flex max-w-3xl gap-3">
        {onBack ? (
          <button type="button" onClick={onBack} className="min-h-[52px] rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-700">
            Back
          </button>
        ) : null}
        <button
          type="button"
          disabled={nextDisabled}
          onClick={onNext}
          className={`min-h-[52px] flex-1 rounded-full px-6 py-3 text-base font-semibold disabled:opacity-40 ${nextClassName}`}
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
}

export default function AuditWizard() {
  const router = useRouter();
  const [stepIdx, setStepIdx] = useState(0);
  const [form, setForm] = useState<AuditFormInput>(emptyForm());
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState("");
  const [needsScreenshot, setNeedsScreenshot] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotDone, setScreenshotDone] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [youtubeRank, setYoutubeRank] = useState<YouTubeRank | null>(null);
  const [youtubeChecking, setYoutubeChecking] = useState(false);

  // Persist across steps (and refreshes) via sessionStorage.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(FORM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AuditFormInput>;
        if (parsed && typeof parsed.name === "string") {
          const base = emptyForm();
          const socials = { ...base.socials };
          for (const p of SOCIAL_PLATFORMS) {
            const saved = (parsed.socials as AuditFormInput["socials"] | undefined)?.[p.key];
            if (saved) socials[p.key] = { ...saved, moneyMethods: saved.moneyMethods ?? [] };
          }
          // Old saves (10-step wizard) had no picker, derive the pick
          // from the socials that had a link.
          const picked =
            parsed.pickedSocials && parsed.pickedSocials.length > 0
              ? parsed.pickedSocials.filter((k) => SOCIAL_PLATFORMS.some((p) => p.key === k))
              : SOCIAL_PLATFORMS.filter((p) => socials[p.key].status === "link").map((p) => p.key);
          setForm({
            ...base,
            ...parsed,
            pickedSocials: picked,
            socials,
            checks: { ...base.checks, ...((parsed.checks as AuditFormInput["checks"] | undefined) ?? {}) },
          });
        }
      }
      const yt = sessionStorage.getItem("leak-finder-youtube-rank");
      if (yt) setYoutubeRank(JSON.parse(yt) as YouTubeRank);
    } catch {
      // Corrupt storage, start fresh.
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Storage full / unavailable, the in-memory form still works.
    }
  }, [form, hydrated]);

  const steps = buildSteps(form);
  const idx = Math.min(stepIdx, steps.length - 1);
  const step = steps[idx];
  const totalSteps = steps.length;

  const set = <K extends keyof AuditFormInput>(key: K, value: AuditFormInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setSocial = (key: SocialKey, status: SocialStatus, url?: string) =>
    setForm((f) => ({ ...f, socials: { ...f.socials, [key]: { ...f.socials[key], status, url: url ?? f.socials[key].url } } }));

  const patchSocial = (key: SocialKey, patch: Partial<AuditFormInput["socials"][SocialKey]>) =>
    setForm((f) => ({ ...f, socials: { ...f.socials, [key]: { ...f.socials[key], ...patch } } }));

  const setCheck = (key: keyof AuditFormInput["checks"], value: boolean | null) =>
    setForm((f) => ({ ...f, checks: { ...f.checks, [key]: value } }));

  /** Picker: tap a card to pick / unpick it. Unpicking marks it "not using". */
  function togglePick(key: SocialKey) {
    setForm((f) => {
      const picked = f.pickedSocials.includes(key)
        ? f.pickedSocials.filter((k) => k !== key)
        : [...f.pickedSocials, key];
      const socials = { ...f.socials };
      socials[key] = {
        ...socials[key],
        status: picked.includes(key) ? "link" : "not_using",
      };
      return { ...f, pickedSocials: picked, socials };
    });
  }

  function markNotUsing(key: SocialKey) {
    setForm((f) => ({
      ...f,
      pickedSocials: f.pickedSocials.filter((k) => k !== key),
      socials: { ...f.socials, [key]: { ...f.socials[key], status: "not_using" } },
    }));
  }

  function toggleMoney(key: SocialKey, method: string) {
    const current = form.socials[key].moneyMethods ?? [];
    patchSocial(key, {
      moneyMethods: current.includes(method) ? current.filter((m) => m !== method) : [...current, method],
    });
  }

  async function checkYouTubeRank() {
    const url = form.socials.youtube.url.trim();
    if (!url) return;
    setYoutubeChecking(true);
    setError("");
    try {
      const res = await fetch("/api/youtube-rank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { rank?: YouTubeRank; error?: string };
      if (!res.ok || !data.rank) throw new Error(data.error || "Could not check your YouTube rank.");
      setYoutubeRank(data.rank);
      try {
        sessionStorage.setItem("leak-finder-youtube-rank", JSON.stringify(data.rank));
      } catch {
        // Ignore storage errors.
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check your YouTube rank.");
    } finally {
      setYoutubeChecking(false);
    }
  }

  async function runAudit(withScreenshot = false) {
    setLoading(true);
    setError("");
    setLoadingMsg("Preparing your report…");
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, screenshotUploaded: withScreenshot || form.screenshotUploaded }),
      });
      const data = (await res.json()) as ApiAuditResponse & { result?: unknown };
      if (!res.ok || !data.result) throw new Error(data.error || "Audit failed. Please try again.");
      sessionStorage.setItem("coach-audit-result", JSON.stringify(data.result));
      sessionStorage.setItem("coach-audit-form", JSON.stringify(form));
      // The full report, with the live LinkedIn research, is emailed
      // to the coach within 3-5 minutes by AZA. The app does not wait
      // for LinkedIn and does not show results on screen, it just
      // confirms the report is on its way.
      setEmailSent(true);
      setLoading(false);
      return;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function uploadScreenshotAndFinish() {
    if (!screenshotFile) {
      // Skip: the audit result is already saved in sessionStorage by
      // the first runAudit call, so go straight to it. Do NOT re-run
      // runAudit(false) here, it would return needsScreenshot again
      // and trap the coach on this panel, and it would save a second
      // row to the Sheet.
      router.push("/results");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", screenshotFile);
      fd.append("email", form.email);
      const up = await fetch("/api/upload-screenshot", { method: "POST", body: fd });
      const upData = (await up.json()) as { ok?: boolean; path?: string; error?: string };
      if (!up.ok) throw new Error(upData.error || "Screenshot upload failed.");
      setForm((f) => ({ ...f, screenshotUploaded: true, screenshotPath: upData.path }));
      setScreenshotDone(true);
      await runAudit(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. You can skip and still see your audit.");
    } finally {
      setLoading(false);
    }
  }

  const next = () => setStepIdx((i) => Math.min(i + 1, steps.length - 1));
  const back = () => setStepIdx((i) => Math.max(i - 1, 0));

  /** One link page per picked social, only the socials the coach picked. */
  function SocialStep({ platformKey }: { platformKey: SocialKey }) {
    const platform = SOCIAL_PLATFORMS.find((p) => p.key === platformKey)!;
    const s = form.socials[platformKey];
    const locked = s.status !== "link";
    const isLinkedIn = platformKey === "linkedin";
    const isYouTube = platformKey === "youtube";
    const isOpenWeb = platformKey === "tiktok" || platformKey === "facebook";
    const urlValue = isLinkedIn ? form.linkedinUrl : s.url;
    const setUrl = (v: string) => {
      if (isLinkedIn) {
        set("linkedinUrl", v);
        setSocial("linkedin", "link", v);
      } else {
        setSocial(platformKey, "link", v);
      }
    };
    const canNext =
      locked ||
      (urlValue.trim().length > 5 &&
        (isLinkedIn ? urlValue.includes("linkedin.com") : true));
    const moneyOptions = isYouTube ? [...MONEY_METHODS, ...YOUTUBE_MONEY_EXTRA] : [...MONEY_METHODS];
    const followersLabel =
      isYouTube ? "Subscribers (roughly)" : isLinkedIn ? "Followers / connections (roughly)" : "Followers (roughly)";
    const viewsLabel =
      isYouTube || platformKey === "tiktok"
        ? "Typical views per video"
        : isLinkedIn || platformKey === "x"
          ? "Typical likes per post"
          : platformKey === "instagram"
            ? "Typical likes per post"
            : "Typical reactions per post";

    return (
      <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-green-700">{platform.label}</p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900">
          {isLinkedIn
            ? "Your LinkedIn"
            : isYouTube
              ? "Your YouTube, we check your rank"
              : `Your ${platform.label}`}
        </h2>
        <p className="mt-2 text-slate-600">
          {isLinkedIn
            ? "This is the main step. Paste your LinkedIn profile link, we’ll read your live profile automatically. No login, no screenshot needed."
            : isYouTube
              ? "Daniel makes AI videos and manages YouTube videos and video editing, so we check your rank: subscribers, views, videos and how recently you posted."
              : isOpenWeb
                ? `${platform.label} opens freely on the web, we read your public profile, no login needed.`
                : `Paste your ${platform.label} profile link, or tell us you don’t use it for work.`}
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">How to get this link</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{platform.howToGetLink}</p>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">What we check on {platform.label}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {platform.whatWeCheck.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>

        {locked ? (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <p className="font-semibold text-amber-900">
              {platform.label}, {s.status === "not_using" ? "Not using this for work, locked" : "Don’t have, locked"}
            </p>
            <p className="mt-1 text-sm text-amber-800">
              {s.status === "not_using"
                ? "This box is locked and will not count as a leak in your report. We’ll note it as an unused channel instead."
                : "This box is locked. We’ll count this as something you don’t have yet in your report."}
            </p>
            <button
              type="button"
              onClick={() => setSocial(platformKey, "link", "")}
              className="mt-3 min-h-[44px] rounded-full border border-amber-500 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              Undo, I do use {platform.label}
            </button>
          </div>
        ) : null}

        <label className="mt-5 block text-sm font-semibold text-slate-800">
          {platform.label} profile URL
          <input
            value={urlValue}
            disabled={locked}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={
              isLinkedIn
                ? "https://www.linkedin.com/in/your-name"
                : isYouTube
                  ? "https://www.youtube.com/@your-channel"
                  : `Your ${platform.label} profile URL`
            }
            className={`mt-1 w-full rounded-xl border px-4 py-3 text-base font-normal ${
              locked ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400" : "border-slate-300 bg-white"
            }`}
          />
        </label>
        {locked ? (
          <p className="mt-2 text-xs text-slate-500">Input locked, click “Undo” above to unlock it and add a link.</p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            {isLinkedIn ? "Example: linkedin.com/in/your-name, make sure your profile is public so we can read it." : "Paste the full profile / channel link."}
          </p>
        )}

        {/* Not using / Don't have, clicking either LOCKS this social's box. */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSocial(platformKey, "link", s.url)}
            className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${s.status === "link" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Add link
          </button>
          <button
            type="button"
            onClick={() => setSocial(platformKey, "not_using")}
            className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${s.status === "not_using" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Not using this for work
          </button>
          <button
            type="button"
            onClick={() => setSocial(platformKey, "dont_have")}
            className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${s.status === "dont_have" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Don’t have
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Clicking “Not using this for work” or “Don’t have” locks this box, it disappears from the checks for this platform. Click “Undo” to unlock it.
        </p>

        {/* Views & engagement, rough ranges, quick to tap on a phone. */}
        {!locked ? (
          <div className="mt-6 rounded-xl border border-slate-200 p-4">
            <p className="font-semibold text-slate-900">Your numbers on {platform.label}</p>
            <p className="mt-1 text-xs text-slate-500">Rough is fine, pick the closest range. We never guess an exact number for you.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {isLinkedIn ? (
                // LinkedIn: followers and monetisation are discovered
                // from the live profile read, so we do not ask for
                // them. Revenue is private and cannot be discovered,
                // so that is what we ask instead.
                <label className="block text-sm font-semibold text-slate-800">
                  How much have you made from your LinkedIn profile?
                  <select
                    value={s.revenueRange ?? ""}
                    onChange={(e) => patchSocial(platformKey, { revenueRange: e.target.value || undefined })}
                    className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal"
                  >
                    <option value="">Not sure / skip</option>
                    {REVENUE_RANGES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block text-sm font-semibold text-slate-800">
                  {followersLabel}
                  <select
                    value={s.followersRange ?? ""}
                    onChange={(e) => patchSocial(platformKey, { followersRange: e.target.value || undefined })}
                    className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal"
                  >
                    <option value="">Not sure / skip</option>
                    {FOLLOWER_RANGES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block text-sm font-semibold text-slate-800">
                {viewsLabel}
                <select
                  value={s.avgViewsRange ?? ""}
                  onChange={(e) => patchSocial(platformKey, { avgViewsRange: e.target.value || undefined })}
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal"
                >
                  <option value="">Not sure / skip</option>
                  {VIEW_RANGES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
            </div>
            {isYouTube ? (
              <label className="mt-3 block text-sm font-semibold text-slate-800">
                Watch hours in the last 12 months
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={s.watchHours ?? ""}
                  onChange={(e) => patchSocial(platformKey, { watchHours: e.target.value === "" ? undefined : Number(e.target.value) })}
                  placeholder="e.g. 2500"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 px-4 py-2 text-base font-normal"
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">YouTube needs 4,000 watch hours in the last 12 months for the Partner Programme.</span>
              </label>
            ) : null}
          </div>
        ) : null}

        {/* Monetisation, tap every way you earn from this audience.
            LinkedIn is excluded: the profile read discovers the
            methods, and revenue is asked above instead. */}
        {!locked && !isLinkedIn ? (
          <div className="mt-4 rounded-xl border border-slate-200 p-4">
            <p className="font-semibold text-slate-900">How do you make money from your {platform.label} audience?</p>
            <p className="mt-1 text-xs text-slate-500">Tap all that apply. If none, leave them all off, your report will say so plainly.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {moneyOptions.map((m) => {
                const on = (s.moneyMethods ?? []).includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMoney(platformKey, m)}
                    aria-pressed={on}
                    className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold ${
                      on ? "border-green-700 bg-green-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-green-700"
                    }`}
                  >
                    {on ? "✓ " : ""}{m}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {isYouTube && s.status === "link" && s.url.trim() ? (
          <div className="mt-5 rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">Check my YouTube rank</span>
              <button
                type="button"
                onClick={checkYouTubeRank}
                disabled={youtubeChecking}
                className="min-h-[44px] rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50"
              >
                {youtubeChecking ? "Checking…" : "Check my rank"}
              </button>
            </div>
            {youtubeRank ? (
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Subscribers</span><strong>{youtubeRank.subscriberCount?.toLocaleString() ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Total views</span><strong>{youtubeRank.viewCount?.toLocaleString() ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Videos</span><strong>{youtubeRank.videoCount ?? "-"}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3"><span className="block text-xs text-slate-500">Last upload</span><strong>{youtubeRank.daysSinceLastUpload === undefined ? "-" : `${youtubeRank.daysSinceLastUpload} day(s) ago`}</strong></div>
              </div>
            ) : null}
            {youtubeRank ? (
              <p className="mt-3 text-sm text-slate-700">
                <strong>Rank:</strong> {youtubeRank.rankLabel} (score {youtubeRank.score}/100)
                {youtubeRank.fetched ? "" : `, ${youtubeRank.note}`}
              </p>
            ) : (
              <p className="mt-3 text-xs text-slate-500">We check subscribers, total views, video count and how recently you posted. This preview uses the same rank check as your final report.</p>
            )}
          </div>
        ) : null}

        <NavButtons onBack={back} onNext={next} nextDisabled={!canNext} />
        {!canNext && !locked ? (
          <p className="mt-3 text-sm text-amber-700">Paste a valid {platform.label} link, or click “Not using this for work” / “Don’t have” to continue.</p>
        ) : null}
      </section>
    );
  }

  const canNextDetails =
    form.name.trim().length > 1 &&
    (form.websiteStatus === "dont-have" || form.websiteUrl.trim().length > 5);
  const canNextEmail = /.+@.+\..+/.test(form.email);
  const pct = Math.round((idx / totalSteps) * 100);

  return (
    <div className="wizard-shell">
      <div className="progress-meta">
        <span>
          Step {idx + 1} of {totalSteps}
          {step ? `: ${step.label}` : ""}
        </span>
        <span>{pct}%</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {form.pickedSocials.length > 0 ? (
        <div className="channel-dots" aria-hidden="true">
          {form.pickedSocials.map((k) => {
            const p = SOCIAL_PLATFORMS.find((x) => x.key === k)!;
            const stepIndex = 2 + form.pickedSocials.indexOf(k);
            const done = stepIndex < idx;
            return (
              <span key={k} className={`cdot${done ? " done" : ""}`}>
                {done ? "✓ " : ""}
                {p.label}
              </span>
            );
          })}
        </div>
      ) : null}
      <div>
        {error ? <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p> : null}
        {loading ? (
          <div className="lf-step-card rounded-2xl bg-white p-8 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-bold text-slate-900">{loadingMsg}</h2>
            <p className="mt-2 text-sm text-slate-600">Saving your audit and getting your report ready. This only takes a few seconds.</p>
          </div>
        ) : emailSent ? (
          <section className="lf-step-card rounded-2xl bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700" aria-hidden="true">✓</div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">You are all set, {form.name ? form.name.split(" ")[0] : "thank you"}</h2>
            <p className="mx-auto mt-3 max-w-md text-slate-600">
              Your full report is on its way to <strong className="text-slate-900">{form.email}</strong>.
              We are researching your LinkedIn profile live right now, and your complete ranking,
              your leaks and what to fix first will land in your inbox in <strong className="text-slate-900">3 to 5 minutes</strong>.
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm text-slate-500">
              Please check your inbox (and your spam folder, just in case). If nothing arrives in 5 minutes, reply to the confirmation or book a free call and we will send it again.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a href="https://calendly.com/danielisagod/30min" target="_blank" rel="noreferrer" className="min-h-[52px] rounded-full bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-500">
                Book a free call with Daniel
              </a>
              <a href="https://danielfemi.com" target="_blank" rel="noreferrer" className="min-h-[52px] rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                Visit danielfemi.com
              </a>
            </div>
          </section>
        ) : needsScreenshot ? (
          /* FALLBACK ONLY, shown only when Bright Data could not read the LinkedIn profile.
             This is NOT the main flow. No login is asked for. */
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">We couldn’t read your LinkedIn profile automatically</h2>
            <p className="mt-3 text-slate-600">
              Your profile may be private, or LinkedIn may have blocked the automatic read.
              You can still get a full audit, optionally upload a screenshot of your LinkedIn profile
              and we’ll complete the check from that. Or skip this step and see your audit based on your answers.
            </p>
            <label className="mt-6 block rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-amber-500">
              <span className="block text-sm font-semibold text-slate-900">Upload a screenshot of your LinkedIn profile (optional)</span>
              <span className="mt-1 block text-xs text-slate-500">PNG or JPG, up to 10 MB. We only use it for your audit.</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="mt-3 w-full text-sm"
                onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
              />
            </label>
            {screenshotFile ? <p className="mt-2 text-sm text-emerald-700">Selected: {screenshotFile.name}</p> : null}
            {screenshotDone ? <p className="mt-2 text-sm text-emerald-700">Screenshot saved.</p> : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={uploadScreenshotAndFinish} disabled={loading} className="min-h-[52px] rounded-full bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-500 disabled:opacity-50">
                {screenshotFile ? "Upload & see my results" : "Skip & see my results"}
              </button>
              <button onClick={() => { setNeedsScreenshot(false); setStepIdx(0); }} className="min-h-[52px] rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                Go back
              </button>
            </div>
          </section>
        ) : step.key === "details" ? (
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">First, you</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Your name &amp; website</h2>
            <p className="mt-2 text-slate-600">Your name first, then your website, that’s where warm traffic lands. No email yet; that comes last.</p>
            <label className="mt-6 block text-sm font-semibold text-slate-800">
              Your name
              <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Sarah Johnson" className="mt-1 min-h-[52px] w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal" />
            </label>
            <label className="mt-4 block text-sm font-semibold text-slate-800">
              Your website
              <input
                value={form.websiteUrl}
                disabled={form.websiteStatus === "dont-have"}
                onChange={(e) => { set("websiteUrl", e.target.value); if (e.target.value.trim()) set("websiteStatus", "link"); }}
                placeholder="https://yourwebsite.com"
                className={`mt-1 min-h-[52px] w-full rounded-xl border px-4 py-3 text-base font-normal ${form.websiteStatus === "dont-have" ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400" : "border-slate-300 bg-white"}`}
              />
            </label>
            <button
              type="button"
              onClick={() => set("websiteStatus", form.websiteStatus === "dont-have" ? "link" : "dont-have")}
              className={`mt-3 min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${form.websiteStatus === "dont-have" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
            >
              {form.websiteStatus === "dont-have" ? "✓ I don’t have a website" : "I don’t have a website"}
            </button>
            <NavButtons onNext={next} nextDisabled={!canNextDetails} />
            {!canNextDetails ? <p className="mt-3 text-sm text-amber-700">Add your name, and your website, or tap “I don’t have a website”.</p> : null}
          </section>
        ) : step.key === "picker" ? (
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Your business socials</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Which social accounts do you use for your business?</h2>
            <p className="mt-2 text-slate-600">
              Tap the ones you use for work. We’ll only ask you for links to the ones you pick, the rest we skip.
              {form.pickedSocials.length > 0 ? ` ${form.pickedSocials.length} picked.` : ""}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {SOCIAL_PLATFORMS.map((p) => {
                const picked = form.pickedSocials.includes(p.key);
                const notUsing = form.socials[p.key].status === "not_using";
                return (
                  <div key={p.key} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => togglePick(p.key)}
                      aria-pressed={picked}
                      className={`min-h-[84px] flex-1 rounded-2xl border-2 p-4 text-left ${
                        picked ? "border-green-700 bg-green-50" : "border-slate-200 bg-white hover:border-green-700"
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{p.label}</span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold ${picked ? "bg-green-700 text-white" : "bg-slate-100 text-slate-400"}`}>
                          {picked ? "✓" : ""}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs leading-snug text-slate-500">{p.hint}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => markNotUsing(p.key)}
                      className={`mt-1 self-start rounded-full px-3 py-1 text-xs font-semibold ${notUsing ? "bg-amber-100 text-amber-800" : "text-slate-500 hover:bg-slate-100"}`}
                    >
                      {notUsing ? "✓ Not using this" : "Not using this"}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Picked a social by mistake? Tap it again to remove it. “Not using this” means we skip it entirely, it won’t count as a leak.
            </p>
            <NavButtons onBack={back} onNext={next} />
          </section>
        ) : step.key.startsWith("social:") ? (
          <SocialStep platformKey={step.key.replace("social:", "") as SocialKey} />
        ) : step.key === "magnets" ? (
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Lead magnets &amp; funnels</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Lead magnets &amp; funnels</h2>
            <p className="mt-2 text-slate-600">Paste links where you have them, or choose “Don’t have”. This is where most leaks hide.</p>
            <div className="mt-6 rounded-xl border border-slate-200 p-4">
              <span className="font-semibold text-slate-900">Lead magnets</span>
              <p className="text-xs text-slate-500">Free guide, checklist, webinar, free call, quiz, anything free people can say yes to.</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => set("leadMagnetsStatus", "link")} className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${form.leadMagnetsStatus === "link" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>Add links</button>
                <button type="button" onClick={() => set("leadMagnetsStatus", "dont-have")} className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${form.leadMagnetsStatus === "dont-have" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700"}`}>Don’t have</button>
              </div>
              {form.leadMagnetsStatus === "dont-have" ? (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Lead magnets, Don’t have, locked. Click “Add links” above to unlock it.</p>
              ) : (
                <textarea value={form.leadMagnets} onChange={(e) => set("leadMagnets", e.target.value)} placeholder="Paste each lead magnet link on a new line" rows={3} className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-3 text-base" />
              )}
            </div>
            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <span className="font-semibold text-slate-900">Funnels</span>
              <p className="text-xs text-slate-500">Landing page + email sequence, webinar funnel, booking funnel, anything that follows up after the first touch.</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => set("funnelsStatus", "link")} className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${form.funnelsStatus === "link" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>Add links</button>
                <button type="button" onClick={() => set("funnelsStatus", "dont-have")} className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold ${form.funnelsStatus === "dont-have" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700"}`}>Don’t have</button>
              </div>
              {form.funnelsStatus === "dont-have" ? (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Funnels, Don’t have, locked. Click “Add links” above to unlock it.</p>
              ) : (
                <textarea value={form.funnels} onChange={(e) => set("funnels", e.target.value)} placeholder="Paste each funnel link on a new line" rows={3} className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-3 text-base" />
              )}
            </div>
            <NavButtons onBack={back} onNext={next} />
          </section>
        ) : step.key === "checks" ? (
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Quick checks</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Four quick questions</h2>
            <p className="mt-2 text-slate-600">Yes, no, or not sure, these feed your score, and a “No” shows up in your report as a named leak.</p>
            <div className="mt-6 space-y-3">
              <YesNo label="When people Google you, do they find you?" value={form.checks.foundOnGoogle} onChange={(v) => setCheck("foundOnGoogle", v)} />
              <YesNo label="Do you have proof or testimonials people can see?" value={form.checks.hasTestimonials} onChange={(v) => setCheck("hasTestimonials", v)} />
              <YesNo label="Can a visitor book with you in two taps?" value={form.checks.bookingInTwoTaps} onChange={(v) => setCheck("bookingInTwoTaps", v)} />
              <YesNo label="Do you email your list at least once a month?" value={form.checks.emailsListMonthly} onChange={(v) => setCheck("emailsListMonthly", v)} />
            </div>
            <NavButtons onBack={back} onNext={next} />
          </section>
        ) : (
          <section className="lf-step-card rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Last step</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Where should we send your results?</h2>
            <p className="mt-2 text-slate-600">
              That’s everything. Add your email and we’ll show you your report, your score, your three
              percentages, your views and how you make money, and every leak to fix. Daniel can also
              follow up with help if you want it.
            </p>
            <label className="mt-6 block text-sm font-semibold text-slate-800">
              Your email
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-1 min-h-[52px] w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal" />
            </label>
            <p className="mt-3 text-xs text-slate-500">No spam, no sharing your details. Just your report, and help if you ask for it.</p>
            <NavButtons
              onBack={back}
              onNext={() => runAudit(false)}
              nextLabel={loading ? "Analysing…" : "See my results →"}
              nextDisabled={!canNextEmail || loading}
              nextClassName="bg-green-600 text-white hover:bg-green-500"
            />
            {!canNextEmail ? <p className="mt-3 text-sm text-amber-700">Add a valid email to see your results.</p> : null}
          </section>
        )}
      </div>
    </div>
  );
}
