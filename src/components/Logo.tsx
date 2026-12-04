import { LOGO_SRC } from "@/config";

export const LOGO_DARK_SRC = "/leak-finder-logo-dark.png";

/**
 * Daniel's real logo, theme aware. Light shows the original emblem on its
 * white background. Dark shows a reworked variant
 * (public/leak-finder-logo-dark.png) with a transparent background, warm off
 * white ink and brighter green, so there is no stark white disc behind it on
 * the dark header. Never generate a fake logo.
 */
export default function Logo({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <span className={`lf-logo relative inline-block shrink-0 overflow-hidden rounded-full ${className}`}>
      <img src={LOGO_SRC} alt="Leak Finder" className="lf-logo-light h-full w-full object-cover" />
      <img src={LOGO_DARK_SRC} alt="" aria-hidden="true" className="lf-logo-dark h-full w-full object-cover" />
    </span>
  );
}
