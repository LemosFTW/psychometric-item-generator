import { type Locale, useLocale } from "../locale";
import { batches } from "./batches";
import { common } from "./common";
import { connectors } from "./connectors";
import { constructs } from "./constructs";
import { guide } from "./guide";
import { items } from "./items";
import { scales } from "./scales";

/**
 * Every interface text, by language. Each area keeps Portuguese and English side by side,
 * and the English object has the type of the Portuguese one, so a missing text fails the
 * type check instead of showing up blank.
 */
const MESSAGES = {
  pt: {
    common: common.pt,
    scales: scales.pt,
    constructs: constructs.pt,
    batches: batches.pt,
    items: items.pt,
    connectors: connectors.pt,
    guide: guide.pt,
  },
  en: {
    common: common.en,
    scales: scales.en,
    constructs: constructs.en,
    batches: batches.en,
    items: items.en,
    connectors: connectors.en,
    guide: guide.en,
  },
};

export type Messages = (typeof MESSAGES)["pt"];

/** The texts of a language, for code outside components. */
export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale];
}

/** The texts of the current interface language. */
export function useT(): Messages {
  return MESSAGES[useLocale()];
}
