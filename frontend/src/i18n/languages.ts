import type { Messages } from "./messages";

/**
 * Languages offered for the items, by the code stored in the scale (the prompt receives the
 * code). Any other code can still be typed with "Outro". Names come from the messages.
 */
export const ITEM_LANGUAGE_CODES = ["pt-BR", "pt-PT", "en", "es", "fr", "de", "it"] as const;

/** "Português (Brasil)" for "pt-BR" (in the interface language); an unknown code as it is. */
export function languageLabel(code: string, t: Messages): string {
  return t.scales.languages[code] ?? code;
}

/** Whether the code is one of the listed languages (otherwise it was typed with "Outro"). */
export function isListedLanguage(code: string): boolean {
  return (ITEM_LANGUAGE_CODES as readonly string[]).includes(code);
}
