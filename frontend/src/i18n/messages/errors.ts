/** Error messages in English, one per code (RNF05); the Portuguese ones are in errorMessages.ts. */
import type { ErrorCode } from "../errorMessages";

export const ERROR_MESSAGES_EN: Readonly<Record<ErrorCode, string>> = {
  network_error: "Could not reach the server. Check that the program is running.",
  validation_error: "Some fields have invalid values. Review the form.",
  unexpected_error: "The server hit an unexpected error. Try again.",
  scale_not_found: "Scale not found. It may have been deleted.",
  construct_not_found: "Construct not found in this scale.",
  construct_acronym_taken:
    "Another construct in this scale already uses this acronym. Choose another.",
  construct_acronym_locked:
    "The acronym cannot change after the construct got batches, because it is part of the item codes.",
  construct_without_definition:
    "The construct has no definition yet. Fill in the definition before generating items.",
  connector_not_found: "Connector not found. It may have been deleted.",
  connector_name_taken: "A connector with this name already exists. Choose another.",
  connector_unknown_provider: "Unknown provider type.",
  connector_api_key_required: "This provider requires an API key.",
  connector_temperature_unsupported:
    "This provider does not accept a temperature. Leave the field blank.",
  connector_key_unreadable:
    "The saved key cannot be read, probably because the SECRET_KEY changed. Enter the API key again.",
  connector_auth_failed:
    "The provider rejected the API key or the access. Check the key in the provider's dashboard.",
  connector_model_not_found:
    "The provider did not find the model or the address. Check the model's exact name.",
  connector_rate_limited:
    "The provider is limiting requests or the credit ran out. Wait or use another connector.",
  connector_timeout:
    "The provider did not answer within the time limit. Raise the connector's time limit or request fewer items.",
  connector_unreachable:
    "Could not reach the provider's address. Check the address and, for a local model, that its server is on.",
  connector_request_failed: "The provider refused the request.",
  connector_invalid_response: "The provider returned an answer in an unexpected format.",
  connector_content_blocked: "The provider blocked the request under its content rules.",
  batch_not_found: "Batch not found in this construct.",
  batch_no_connector: "Choose a connector or set a default connector before generating.",
  batch_invalid_response:
    "The model's answer could not be read. Generate again with fewer items; if it keeps happening, switch connectors.",
  batch_connector_missing: "The connector was deleted before the batch ran.",
  batch_interrupted: "The server stopped before the batch finished. Generate the batch again.",
  batch_unexpected_error: "Unexpected error during generation. Generate the batch again.",
  batch_compare_same_batch: "Choose two different batches to compare.",
  batch_compare_other_construct: "Only batches of the same construct can be compared.",
  batch_compare_not_completed: "Only completed batches, which have items, can be compared.",
  item_not_found: "Item not found in this scale.",
  item_duplicate_of_itself: "An item cannot be a duplicate of itself.",
  item_duplicate_target_not_found: "The original item must be another item of the same scale.",
  item_duplicate_of_duplicate:
    "The chosen item is already marked as a duplicate. Mark this one as a duplicate of the original item.",
  export_unknown_format: "Unknown file format.",
};
