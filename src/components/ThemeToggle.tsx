"use client";

import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
export const THEME_STORAGE_KEY = "leak-finder-theme";

/** Light is the default, the white version in the style of Daniel's landing page design. */
export const DEFAULT_THEME: Theme = "light";

export function getStoredTheme(): Theme | null {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable, the theme still applies for this visit.
  }
}

/**
 * Header button that switches the whole site between Light (default, the
 * white version) and Dark (the deep green into black premium look).
 * The choice is saved in localStorage, so it sticks on the next visit.
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);

  useEffect(() => {
    const stored = getStoredTheme();
    const current = document.documentElement.getAttribute("data-theme");
    const resolved: Theme = stored ?? (current === "light" ? "light" : "dark");
    setTheme(resolved);
    applyTheme(resolved);
  }, []);

  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        setTheme(next);
        applyTheme(next);
      }}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="theme-toggle"
    >
      <span aria-hidden="true">{theme === "dark" ? "☾" : "☀"}</span>
      <span className="hidden sm:inline">{theme === "dark" ? "Dark" : "Light"}</span>
    </button>
  );
}
