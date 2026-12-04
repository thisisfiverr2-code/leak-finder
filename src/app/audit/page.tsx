import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import AuditWizard from "@/components/AuditWizard";
import { APP_NAME } from "@/config";

/**
 * The audit page is a thin wrapper now: the wizard itself lives in
 * components/AuditWizard.tsx, and the same wizard is shown on the
 * homepage (in the luxury section), exactly like the preview.
 */
export default function AuditPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="lf-header border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 justify-self-start">
            <Logo className="h-10 w-10" />
            <span className="font-bold text-slate-900">{APP_NAME}</span>
          </Link>
          <div className="flex items-center justify-center">
            <ThemeToggle />
          </div>
          <span className="hidden justify-self-end text-sm text-slate-500 sm:inline">Your audit</span>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8">
        <AuditWizard />
      </div>
    </main>
  );
}
