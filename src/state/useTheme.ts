import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/** Colour theme applied to the document. */
export type Theme = "light" | "dark";

const STORAGE_KEY = "forseti-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Read the theme the user picked earlier. Storage can be blocked by browser policy. */
function readPickedTheme(): Theme | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function savePickedTheme(theme: Theme): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
    return true;
  } catch {
    // The choice still applies to this page view.
    return false;
  }
}

function darkQuery(): MediaQueryList | null {
  return typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : null;
}

function subscribeToSystem(onChange: () => void): () => void {
  const query = darkQuery();
  query?.addEventListener("change", onChange);
  return () => {
    query?.removeEventListener("change", onChange);
  };
}

function systemTheme(): Theme {
  return darkQuery()?.matches === true ? "dark" : "light";
}

/** Follow the system theme until the user picks one, then keep that choice. */
export function useTheme(): { readonly theme: Theme; readonly toggleTheme: () => void } {
  const [picked, setPicked] = useState<Theme | null>(readPickedTheme);
  const system = useSyncExternalStore(subscribeToSystem, systemTheme);
  const theme = picked ?? system;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    savePickedTheme(next);
    setPicked(next);
  }, [theme]);

  return { theme, toggleTheme };
}
