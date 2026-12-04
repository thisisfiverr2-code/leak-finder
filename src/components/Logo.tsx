import { LOGO_SRC } from "@/config";

/**
 * Daniel's real logo, exactly as he sent it, in both themes.
 * The original emblem on its white background, shown whole
 * (object-contain) in a white disc, like the preview. Never
 * generate a fake logo, and never recolour it. There is no dark
 * variant: the reworked dark file looked nothing like the logo
 * Daniel sent, so it is not used.
 */
export default function Logo({ className = "h-[42px] w-[42px]" }: { className?: string }) {
  return (
    <span className={`lf-logo relative inline-block shrink-0 overflow-hidden rounded-full bg-[#fffef9] ${className}`}>
      <img src={LOGO_SRC} alt="Leak Finder" className="h-full w-full object-contain" />
    </span>
  );
}
