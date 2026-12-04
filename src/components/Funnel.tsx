import type { StageScore } from "@/lib/types";

export function statusLabel(status: StageScore["status"]) {
  if (status === "good") return { text: "Strong", cls: "bg-emerald-100 text-emerald-800" };
  if (status === "warning") return { text: "Leaking", cls: "bg-amber-100 text-amber-800" };
  return { text: "Critical leak", cls: "bg-red-100 text-red-800" };
}

export default function Funnel({ stages }: { stages: StageScore[] }) {
  return (
    <div className="space-y-3">
      {stages.map((s) => {
        const l = statusLabel(s.status);
        return (
          <div key={s.stage} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-navy-900">{s.label}</span>
                <span className="ml-2 text-sm text-slate-500">{s.summary}</span>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${l.cls}`}>
                {l.text} · {s.score}/100
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <div
                className={s.status === "good" ? "h-full bg-emerald-500" : s.status === "warning" ? "h-full bg-amber-500" : "h-full bg-red-500"}
                style={{ width: `${s.score}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
