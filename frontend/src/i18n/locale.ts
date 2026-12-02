import { useSyncExternalStore } from "react";

/** The interface languages. Portuguese is the default; the choice is kept in the browser. */
export type Locale = "pt" | "en";

export const LOCALES: readonly Locale[] = ["pt", "en"];

const STORAGE_KEY = "interface-language";
const listeners = new Set<() => void>();

/** The language chosen in this browser, or Portuguese. */
export function currentLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "en" ? "en" : "pt";
}

/**
 * Switch the interface language.
 *
 * Steps:
 *   1. Keep the choice in the browser, so it survives a reload.
 *   2. Tell the page's language to the browser and screen readers (<html lang>).
 *   3. Re-render every component that reads the language.
 */
export function setLocale(locale: Locale): void {
  // 1.
  localStorage.setItem(STORAGE_KEY, locale);
  // 2.
  document.documentElement.lang = htmlLang(locale);
  // 3.
  for (const listener of listeners) {
    listener();
  }
}

/** The value of <html lang> for a locale. */
export function htmlLang(locale: Locale): string {
  return locale === "pt" ? "pt-BR" : "en";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current interface language; the component re-renders when it changes. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, currentLocale);
}
