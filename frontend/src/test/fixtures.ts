import type { Batch, Connector, Construct, Item, Provider, Scale } from "../api/types";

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

export function aConstruct(overrides: Partial<Construct> = {}): Construct {
  return {
    id: 1,
    scale_id: 1,
    name: "Autoeficácia no planejamento",
    acronym: "PL",
    definition: "Crença do professor na própria capacidade de planejar aulas.",
    reference_examples: [],
    item_referent: null,
    accepts_batches: true,
    ...overrides,
  };
}

export function aBatch(overrides: Partial<Batch> = {}): Batch {
  return {
    id: 1,
    construct_id: 1,
    connector_id: 1,
    connector_name: "Modelo local",
    model_used: "llama3",
    temperature: null,
    requested_count: 10,
    reversed_ratio: 0.2,
    response_format: null,
    extra_instructions: null,
    status: "completed",
    error_code: null,
    error_message: null,
    warning_message: null,
    item_count: 10,
    created_at: "2026-12-01T12:00:00Z",
    finished_at: "2026-12-01T12:01:00Z",
    prompt: "prompt",
    raw_response: "{}",
    ...overrides,
  };
}

export function anItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 1,
    code: "PL01",
    batch_id: 1,
    construct_id: 1,
    original_text: "Consigo planejar uma aula híbrida.",
    text: "Consigo planejar uma aula híbrida.",
    is_edited: false,
    is_reversed: false,
    status: "pending",
    duplicate_of_id: null,
    duplicate_of_code: null,
    response_format: null,
    updated_at: "2026-12-01T12:00:00Z",
    ...overrides,
  };
}

/** The three providers as the server describes them. */
export const PROVIDERS: Provider[] = [
  {
    provider_type: "openai_compatible",
    display_name: "OpenAI-compatible",
    default_base_url: "https://api.openai.com/v1",
    requires_api_key: false,
    supports_temperature: true,
  },
  {
    provider_type: "anthropic",
    display_name: "Anthropic",
    default_base_url: "https://api.anthropic.com",
    requires_api_key: true,
    supports_temperature: false,
  },
  {
    provider_type: "gemini",
    display_name: "Google Gemini",
    default_base_url: "https://generativelanguage.googleapis.com/v1beta",
    requires_api_key: true,
    supports_temperature: true,
  },
];
