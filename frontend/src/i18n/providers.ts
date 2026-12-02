import type { Messages } from "./messages";

/** Provider names that are the same in every language. */
const BRAND_NAMES: Readonly<Record<string, string>> = {
  anthropic: "Anthropic",
  gemini: "Google Gemini",
};

/** Name of a provider type; a new provider shows the server's own name. */
export function providerLabel(providerType: string, t: Messages, serverName?: string): string {
  return (
    t.connectors.providers[providerType] ?? BRAND_NAMES[providerType] ?? serverName ?? providerType
  );
}
