/** Provider names as the manual writes them (Tarefa 3); the API sends English names. */
const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  openai_compatible: "Compatível com OpenAI",
  anthropic: "Anthropic",
  gemini: "Google Gemini",
};

/** Portuguese name of a provider type; a new provider shows the server's own name. */
export function providerLabel(providerType: string, serverName?: string): string {
  return PROVIDER_LABELS[providerType] ?? serverName ?? providerType;
}
