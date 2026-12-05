import { useCallback, useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "glass" | "ios" | "system";

const STORAGE_KEY = "socialmax-theme";
const THEME_EVENT = "socialmax-theme-change";

function getStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (
    stored === "light" ||
    stored === "dark" ||
    stored === "glass" ||
    stored === "ios" ||
    stored === "system"
  ) {
    return stored;
  }
  return "dark";
}

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === "dark" || pref === "glass" || pref === "ios") return true;
  if (pref === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function applyThemeToDom(pref: ThemePreference): "light" | "dark" {
  const dark = resolveIsDark(pref);
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("theme-glass", pref === "glass");
    document.documentElement.classList.toggle("theme-ios", pref === "ios");
  }
  return dark ? "dark" : "light";
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemePreference>(getStoredTheme);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
    resolveIsDark(getStoredTheme()) ? "dark" : "light",
  );

  const setTheme = useCallback((next: ThemePreference) => {
    const resolved = applyThemeToDom(next);
    setThemeState(next);
    setResolvedTheme(resolved);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent<ThemePreference>(THEME_EVENT, { detail: next }));
    }
  }, []);

  useEffect(() => {
    setResolvedTheme(applyThemeToDom(theme));

    const onThemeEvent = (e: Event) => {
      const next = (e as CustomEvent<ThemePreference>).detail;
      if (!next) return;
      setThemeState(next);
      setResolvedTheme(applyThemeToDom(next));
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = getStoredTheme();
      setThemeState(next);
      setResolvedTheme(applyThemeToDom(next));
    };

    window.addEventListener(THEME_EVENT, onThemeEvent);
    window.addEventListener("storage", onStorage);

    let media: MediaQueryList | undefined;
    const onMediaChange = () => {
      if (theme === "system") {
        setResolvedTheme(applyThemeToDom("system"));
      }
    };
    if (theme === "system") {
      media = window.matchMedia?.("(prefers-color-scheme: dark)");
      media?.addEventListener("change", onMediaChange);
    }

    return () => {
      window.removeEventListener(THEME_EVENT, onThemeEvent);
      window.removeEventListener("storage", onStorage);
      media?.removeEventListener("change", onMediaChange);
    };
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: ThemePreference =
      theme === "system"
        ? resolveIsDark("system")
          ? "light"
          : "dark"
        : theme === "dark" || theme === "glass" || theme === "ios"
          ? "light"
          : "dark";
    setTheme(next);
  }, [theme, setTheme]);

  return {
    theme,
    resolvedTheme,
    isGlass: theme === "glass",
    isIos: theme === "ios",
    setTheme,
    toggleTheme,
  };
}
