/**
 * Languages offered for the items, by the code stored in the scale (the prompt receives the
 * code). Any other code can still be typed with "Outro".
 */
export const ITEM_LANGUAGES = [
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "pt-PT", label: "Português (Portugal)" },
  { code: "en", label: "Inglês" },
  { code: "es", label: "Espanhol" },
  { code: "fr", label: "Francês" },
  { code: "de", label: "Alemão" },
  { code: "it", label: "Italiano" },
] as const;

/** "Português (Brasil)" for "pt-BR"; an unknown code is shown as it is. */
export function languageLabel(code: string): string {
  return ITEM_LANGUAGES.find((language) => language.code === code)?.label ?? code;
}

/** Whether the code is one of the listed languages (otherwise it was typed with "Outro"). */
export function isListedLanguage(code: string): boolean {
  return ITEM_LANGUAGES.some((language) => language.code === code);
}
