import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Connector, ConnectorInput, Provider } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";
import { useTestConnector, useTestConnectorDraft } from "../../hooks/useConnectors";
import { providerLabel } from "../../i18n/providers";
import { ConnectionResult } from "./ConnectionResult";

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
        <Field label="Nome" hint="Para reconhecer o conector, por exemplo “Ollama no notebook”.">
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
        <Field label="Tipo de provedor">
          {({ inputId }) => (
            <select
              id={inputId}
              value={providerType}
              onChange={(event) => setProviderType(event.target.value)}
            >
              {providers.map((option) => (
                <option key={option.provider_type} value={option.provider_type}>
                  {providerLabel(option.provider_type, option.display_name)}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field
        label="Endereço do serviço"
        hint={
          <>
            Deixe em branco para usar {provider?.default_base_url ?? "o endereço padrão"}. Para um
            modelo local no Ollama, use http://localhost:11434/v1; se o programa estiver em Docker e
            o modelo no seu computador, use http://host.docker.internal:11434/v1.
          </>
        }
      >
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
      <Field label="Modelo" hint="O nome exato, como aparece na documentação do provedor.">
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
        label="Chave de API"
        hint={
          hasStoredKey
            ? "Já existe uma chave salva. Deixe em branco para mantê-la."
            : provider?.requires_api_key
              ? "Obrigatória para este provedor. Fica guardada criptografada no servidor."
              : "Opcional. Modelos locais costumam não precisar."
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
          Apagar a chave salva
        </label>
      )}
      <div className="field-row">
        {provider?.supports_temperature && (
          <Field label="Temperatura" hint="Opcional, de 0 a 2. Valores baixos variam menos.">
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
        <Field label="Tempo limite (segundos)" hint="De 1 a 600.">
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
          {testResult.isPending ? "Testando…" : "Testar conexão"}
        </button>
        <button type="submit" className="button button-primary" disabled={busy}>
          {submitLabel}
        </button>
        <Link className="button" to="/conectores">
          Cancelar
        </Link>
      </div>
      {testsSavedConnector && (
        <p className="field-hint">
          O teste usa a chave salva e os dados salvos; salve antes para testar as alterações.
        </p>
      )}
      {testResult.data && <ConnectionResult result={testResult.data} />}
      {testResult.isError && <ErrorNotice error={testResult.error} />}
    </form>
  );
}
