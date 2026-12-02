import { ApiError } from "../api/errors";
import type { Locale } from "./locale";
import { ERROR_MESSAGES_EN } from "./messages/errors";

/**
 * Portuguese text for each error code the API or the client can produce (RNF05). The
 * server answers in English with a stable `code`; the interface shows the text below, or
 * its English version (messages/errors.ts). Each message says what happened and, when
 * there is one, what to do next.
 */
export const ERROR_MESSAGES = {
  // Client
  network_error: "Não foi possível falar com o servidor. Confira se o programa está rodando.",
  validation_error: "Alguns campos estão com valores inválidos. Revise o formulário.",
  unexpected_error: "O servidor encontrou um erro inesperado. Tente de novo.",

  // Scales and constructs
  scale_not_found: "Escala não encontrada. Ela pode ter sido excluída.",
  construct_not_found: "Construto não encontrado nesta escala.",
  construct_acronym_taken: "Já existe outro construto com essa sigla nesta escala. Escolha outra.",
  construct_acronym_locked:
    "A sigla não pode mudar depois que o construto recebeu lotes, porque ela faz parte dos códigos dos itens.",
  construct_without_definition:
    "O construto ainda não tem definição. Preencha a definição antes de gerar itens.",

  // Connectors
  connector_not_found: "Conector não encontrado. Ele pode ter sido excluído.",
  connector_name_taken: "Já existe um conector com esse nome. Escolha outro.",
  connector_unknown_provider: "Tipo de provedor desconhecido.",
  connector_api_key_required: "Este provedor exige uma chave de API.",
  connector_temperature_unsupported:
    "Este provedor não aceita temperatura. Deixe o campo em branco.",
  connector_key_unreadable:
    "A chave salva não pode ser lida, provavelmente porque a SECRET_KEY mudou. Cadastre a chave de API de novo.",
  connector_auth_failed:
    "O provedor recusou a chave de API ou o acesso. Confira a chave no painel do provedor.",
  connector_model_not_found:
    "O provedor não encontrou o modelo ou o endereço. Confira o nome exato do modelo.",
  connector_rate_limited:
    "O provedor está limitando os pedidos ou o crédito acabou. Aguarde ou use outro conector.",
  connector_timeout:
    "O provedor não respondeu dentro do tempo limite. Aumente o tempo limite do conector ou peça menos itens.",
  connector_unreachable:
    "Não foi possível alcançar o endereço do provedor. Confira o endereço e, se for um modelo local, se o servidor está ligado.",
  connector_request_failed: "O provedor recusou o pedido.",
  connector_invalid_response: "O provedor devolveu uma resposta em formato inesperado.",
  connector_content_blocked: "O provedor bloqueou o pedido pelas suas regras de conteúdo.",

  // Batches
  batch_not_found: "Lote não encontrado neste construto.",
  batch_no_connector: "Escolha um conector ou defina um conector padrão antes de gerar.",
  batch_invalid_response:
    "A resposta do modelo não pôde ser lida. Gere de novo com menos itens; se continuar, troque de conector.",
  batch_connector_missing: "O conector foi excluído antes de o lote rodar.",
  batch_interrupted: "O servidor parou antes de o lote terminar. Gere o lote de novo.",
  batch_unexpected_error: "Erro inesperado durante a geração. Gere o lote de novo.",
  batch_compare_same_batch: "Escolha dois lotes diferentes para comparar.",
  batch_compare_other_construct: "Só é possível comparar lotes do mesmo construto.",
  batch_compare_not_completed: "Só é possível comparar lotes concluídos, que têm itens.",

  // Items and export
  item_not_found: "Item não encontrado nesta escala.",
  item_duplicate_of_itself: "Um item não pode ser duplicado de si mesmo.",
  item_duplicate_target_not_found: "O item original precisa ser outro item da mesma escala.",
  item_duplicate_of_duplicate:
    "O item escolhido já está marcado como duplicado. Marque este como duplicado do item original.",
  export_unknown_format: "Formato de arquivo desconhecido.",
} satisfies Record<string, string>;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

const BY_LOCALE: Record<Locale, Readonly<Record<string, string>>> = {
  pt: ERROR_MESSAGES,
  en: ERROR_MESSAGES_EN,
};

/** Message for an error code in the interface language; unknown codes get a generic one. */
export function messageForCode(code: string, locale: Locale = "pt"): string {
  const messages = BY_LOCALE[locale];
  return messages[code] ?? messages.unexpected_error ?? "";
}

/** Message for anything a request may throw, in the interface language. */
export function errorMessage(error: unknown, locale: Locale = "pt"): string {
  if (error instanceof ApiError) {
    return messageForCode(error.code, locale);
  }
  return messageForCode("unexpected_error", locale);
}
