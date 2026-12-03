import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Connector, ConnectorInput, Provider } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";
import { useTestConnector, useTestConnectorDraft } from "../../hooks/useConnectors";
import { providerLabel } from "../../i18n/providers";
import { ConnectionResult } from "./ConnectionResult";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

interface ConnectorFormProps {
  providers: Provider[];
  initial?: Connector;
  submitLabel: string;
  busy: boolean;
  error: unknown;
  onSubmit: (data: ConnectorInput) => void;
}

/** Provider, address, model, key and default parameters of a connector (Tarefa 3). */
export function ConnectorForm(props: ConnectorFormProps) {
  const { providers, initial, submitLabel, busy, error, onSubmit } = props;
  const t = useT();
  const f = t.connectors.form;
  const [name, setName] = useState(initial?.name ?? "");
  const [providerType, setProviderType] = useState(
    initial?.provider_type ?? providers[0]?.provider_type ?? "",
  );
  const [baseUrl, setBaseUrl] = useState(initial?.base_url ?? "");
  const [model, setModel] = useState(initial?.model ?? "");
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [temperature, setTemperature] = useState(initial?.temperature?.toString() ?? "");
  const [timeout, setTimeoutSeconds] = useState(initial?.timeout_seconds ?? 120);
  const testDraft = useTestConnectorDraft();
  const testSaved = useTestConnector();
  const provider = providers.find((candidate) => candidate.provider_type === providerType);
  const hasStoredKey = Boolean(initial?.has_api_key) && !clearKey;
  // Editing without typing a key: only the saved connector has the key to test with.
  const testsSavedConnector = initial !== undefined && !apiKey && hasStoredKey;
  const testResult = testsSavedConnector ? testSaved : testDraft;

  function data(): ConnectorInput {
    return {
      name,
      provider_type: providerType,
      base_url: baseUrl,
      model,
      api_key: apiKey,
      clear_api_key: clearKey,
      temperature: provider?.supports_temperature && temperature ? Number(temperature) : null,
      timeout_seconds: timeout,
    };
  }

  /**
   * Testar conexão (Tarefa 3, step 5).
   *
   * Steps:
   *   1. Editing with a key already saved and no new key typed: test the saved connector,
   *      since the browser never has the saved key (RNF02).
   *   2. Otherwise test the data as typed, before saving.
   */
  function testConnection() {
    if (initial !== undefined && testsSavedConnector) {
      // 1.
      testSaved.mutate(initial.id);
    } else {
      // 2.
      testDraft.mutate(data());
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(data());
  }

  return (
    <form className="form" onSubmit={submit}>
      {error !== null && <ErrorNotice error={error} />}
      <div className="field-row">
        <Field label={f.name} hint={f.nameHint}>
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={200}
            />
          )}
        </Field>
        <Field label={f.provider}>
          {({ inputId }) => (
            <select
              id={inputId}
              value={providerType}
              onChange={(event) => setProviderType(event.target.value)}
            >
              {providers.map((option) => (
                <option key={option.provider_type} value={option.provider_type}>
                  {providerLabel(option.provider_type, t, option.display_name)}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label={f.address} hint={f.addressHint(provider?.default_base_url)}>
        {({ inputId, hintId }) => (
          <input
            id={inputId}
            aria-describedby={hintId}
            type="url"
            placeholder={provider?.default_base_url}
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
            maxLength={500}
          />
        )}
      </Field>
      <Field label={f.model} hint={f.modelHint}>
        {({ inputId, hintId }) => (
          <input
            id={inputId}
            aria-describedby={hintId}
            value={model}
            onChange={(event) => setModel(event.target.value)}
            required
            maxLength={200}
          />
        )}
      </Field>
      <Field
        label={f.apiKey}
        hint={
          hasStoredKey ? f.keyStored : provider?.requires_api_key ? f.keyRequired : f.keyOptional
        }
      >
        {({ inputId, hintId }) => (
          <input
            id={inputId}
            aria-describedby={hintId}
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            required={Boolean(provider?.requires_api_key) && !hasStoredKey}
          />
        )}
      </Field>
      {initial?.has_api_key && (
        <label className="choice">
          <input
            type="checkbox"
            checked={clearKey}
            onChange={(event) => setClearKey(event.target.checked)}
          />
          {f.clearKey}
        </label>
      )}
      <div className="field-row">
        {provider?.supports_temperature && (
          <Field label={f.temperature} hint={f.temperatureHint}>
            {({ inputId, hintId }) => (
              <input
                id={inputId}
                aria-describedby={hintId}
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={temperature}
                onChange={(event) => setTemperature(event.target.value)}
              />
            )}
          </Field>
        )}
        <Field label={f.timeout} hint={f.timeoutHint}>
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              type="number"
              min={1}
              max={600}
              required
              value={timeout}
              onChange={(event) => setTimeoutSeconds(event.target.valueAsNumber)}
            />
          )}
        </Field>
      </div>

      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={testResult.isPending || !model}
          onClick={testConnection}
        >
          {testResult.isPending ? t.connectors.testing : t.connectors.test}
        </button>
        <button type="submit" className="button button-primary" disabled={busy}>
          {submitLabel}
        </button>
        <Link className="button" to={paths.connectors}>
          {t.common.cancel}
        </Link>
      </div>
      {testsSavedConnector && <p className="field-hint">{f.savedTest}</p>}
      {testResult.data && <ConnectionResult result={testResult.data} />}
      {testResult.isError && <ErrorNotice error={testResult.error} />}
    </form>
  );
}
