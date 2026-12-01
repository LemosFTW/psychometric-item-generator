import type { Connector, Scale } from "../api/types";

/** Valid API data, so each test only spells out what it is about. */
export function aScale(overrides: Partial<Scale> = {}): Scale {
  return {
    id: 1,
    name: "Exemplo: autoeficácia docente no ensino híbrido",
    description: null,
    objective: null,
    item_language: "pt-BR",
    created_at: "2026-12-01T12:00:00Z",
    ...overrides,
  };
}

export function aConnector(overrides: Partial<Connector> = {}): Connector {
  return {
    id: 1,
    name: "Modelo local",
    provider_type: "openai_compatible",
    base_url: "http://localhost:11434/v1",
    model: "llama3",
    has_api_key: false,
    temperature: null,
    timeout_seconds: 120,
    is_default: false,
    ...overrides,
  };
}
