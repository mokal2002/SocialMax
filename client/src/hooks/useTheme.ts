import { useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "glass" | "system";

const STORAGE_KEY = "socialmax-theme";

function getStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "glass" || stored === "system") {
    return stored;
  }
  return "dark";
}

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === "dark" || pref === "glass") return true;
  if (pref === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemePreference>(getStoredTheme);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
    resolveIsDark(getStoredTheme()) ? "dark" : "light",
  );

  useEffect(() => {
    const apply = (pref: ThemePreference) => {
      const dark = resolveIsDark(pref);
      const glass = pref === "glass";
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.classList.toggle("theme-glass", glass);
      setResolvedTheme(dark ? "dark" : "light");
    };

    apply(theme);
    window.localStorage.setItem(STORAGE_KEY, theme);

    if (theme !== "system") return;
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return;
    const onChange = () => apply("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      if (prev === "system") return resolveIsDark("system") ? "light" : "dark";
      return prev === "dark" || prev === "glass" ? "light" : "dark";
    });
  };

  return { theme, resolvedTheme, isGlass: theme === "glass", setTheme, toggleTheme };
}
