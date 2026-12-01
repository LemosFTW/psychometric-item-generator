import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { Connector } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Field } from "../../components/Field";
import { PageHeader } from "../../components/PageHeader";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useStartBatch } from "../../hooks/useBatches";
import { useConnectors } from "../../hooks/useConnectors";
import { useConstruct } from "../../hooks/useConstructs";
import { providerLabel } from "../../i18n/providers";
import { acknowledgeSendWarning, needsSendWarning } from "../../lib/externalProviders";
import { useNumberParam } from "../../lib/useNumberParam";
import { FORMAT_OPTIONS, type FormatType, type FormState, toBatchInput } from "./batchForm";

/** Gerar itens (Tarefa 5): the batch request form. */
export function GeneratePage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const construct = useConstruct(scaleId, constructId);
  const connectors = useConnectors();
  const constructPath = `/escalas/${scaleId}/construtos/${constructId}`;

  return (
    <section className="page" aria-labelledby="generate-title">
      <PageHeader
        title="Gerar itens"
        titleId="generate-title"
        context={
          <Link to={constructPath}>
            {construct.data
              ? `${construct.data.acronym} – ${construct.data.name}`
              : "Voltar para o construto"}
          </Link>
        }
        lead="Para modelos locais ou definições longas, prefira lotes de dez a vinte itens: as respostas falham menos e a revisão fica mais fácil."
      />
      {connectors.isPending && <LoadingNotice>Carregando conectores…</LoadingNotice>}
      {connectors.isError && <ErrorNotice error={connectors.error} />}
      {connectors.data?.length === 0 && (
        <EmptyNotice>
          Nenhum conector cadastrado. Cadastre um conector em Conectores antes de gerar itens.
        </EmptyNotice>
      )}
      {connectors.data && connectors.data.length > 0 && (
        <GenerateForm
          scaleId={scaleId}
          constructId={constructId}
          connectors={connectors.data}
          cancelTo={constructPath}
        />
      )}
    </section>
  );
}

interface GenerateFormProps {
  scaleId: number;
  constructId: number;
  connectors: Connector[];
  cancelTo: string;
}

function GenerateForm({ scaleId, constructId, connectors, cancelTo }: GenerateFormProps) {
  const navigate = useNavigate();
  const start = useStartBatch(scaleId, constructId);
  const defaultConnector = connectors.find((connector) => connector.is_default) ?? connectors[0];
  const [form, setForm] = useState<FormState>({
    count: 10,
    reversedPercent: 0,
    connectorId: defaultConnector?.id ?? null,
    formatType: "",
    points: 5,
    dichotomous: "yes_no",
    otherDescription: "",
    instructions: "",
  });
  const [warningFor, setWarningFor] = useState<Connector | null>(null);
  const chosen = connectors.find((connector) => connector.id === form.connectorId);
  const usesPoints = FORMAT_OPTIONS.some(
    (option) => option.value === form.formatType && option.defaultPoints !== undefined,
  );

  function update<Key extends keyof FormState>(key: Key, value: FormState[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function chooseFormat(formatType: FormatType) {
    const option = FORMAT_OPTIONS.find((candidate) => candidate.value === formatType);
    setForm((current) => ({
      ...current,
      formatType,
      points: option?.defaultPoints ?? current.points,
    }));
  }

  function send() {
    start.mutate(toBatchInput(form), { onSuccess: () => void navigate(cancelTo) });
  }

  /**
   * Generate, warning first when the data would leave for an external provider (RNF03).
   *
   * Steps:
   *   1. If the chosen connector is external and the user has not been warned about it in
   *      this browser yet, show the warning and stop; confirming it continues at step 2.
   *   2. Start the batch and go back to the construct, where it shows as running.
   */
  function submit(event: FormEvent) {
    event.preventDefault();
    // 1.
    if (chosen && needsSendWarning(chosen)) {
      setWarningFor(chosen);
      return;
    }
    // 2.
    send();
  }

  return (
    <form className="form" onSubmit={submit}>
      {start.isError && <ErrorNotice error={start.error} />}
      <div className="field-row">
        <Field label="Quantidade de itens" hint="De 1 a 100.">
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              type="number"
              min={1}
              max={100}
              required
              value={form.count}
              onChange={(event) => update("count", event.target.valueAsNumber)}
            />
          )}
        </Field>
        <Field label="Itens invertidos (%)" hint="Por exemplo, 20 para cerca de um quinto.">
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              type="number"
              min={0}
              max={100}
              required
              value={form.reversedPercent}
              onChange={(event) => update("reversedPercent", event.target.valueAsNumber)}
            />
          )}
        </Field>
      </div>
      <Field label="Conector">
        {({ inputId }) => (
          <select
            id={inputId}
            value={form.connectorId ?? ""}
            onChange={(event) => update("connectorId", Number(event.target.value))}
          >
            {connectors.map((connector) => (
              <option key={connector.id} value={connector.id}>
                {connector.name} ({providerLabel(connector.provider_type)}, {connector.model})
                {connector.is_default ? ", padrão" : ""}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="field-row">
        <Field label="Formato de resposta" hint="Opcional.">
          {({ inputId, hintId }) => (
            <select
              id={inputId}
              aria-describedby={hintId}
              value={form.formatType}
              onChange={(event) => chooseFormat(event.target.value as FormatType)}
            >
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {usesPoints && (
          <Field label="Número de pontos" hint="De 2 a 11.">
            {({ inputId, hintId }) => (
              <input
                id={inputId}
                aria-describedby={hintId}
                type="number"
                min={2}
                max={11}
                required
                value={form.points}
                onChange={(event) => update("points", event.target.valueAsNumber)}
              />
            )}
          </Field>
        )}
        {form.formatType === "dichotomous" && (
          <Field label="Respostas">
            {({ inputId }) => (
              <select
                id={inputId}
                value={form.dichotomous}
                onChange={(event) =>
                  update("dichotomous", event.target.value as FormState["dichotomous"])
                }
              >
                <option value="yes_no">Sim / não</option>
                <option value="true_false">Verdadeiro / falso</option>
              </select>
            )}
          </Field>
        )}
      </div>
      {form.formatType === "other" && (
        <Field label="Descrição do formato">
          {({ inputId }) => (
            <input
              id={inputId}
              required
              maxLength={500}
              value={form.otherDescription}
              onChange={(event) => update("otherDescription", event.target.value)}
            />
          )}
        </Field>
      )}
      <Field
        label="Instruções adicionais"
        hint="Opcional. Por exemplo: público-alvo, tamanho máximo do item, termos a evitar."
      >
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            maxLength={2000}
            value={form.instructions}
            onChange={(event) => update("instructions", event.target.value)}
          />
        )}
      </Field>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={start.isPending}>
          Gerar
        </button>
        <Link className="button" to={cancelTo}>
          Cancelar
        </Link>
      </div>

      <ConfirmDialog
        open={warningFor !== null}
        title="Enviar os dados a um provedor externo?"
        confirmLabel="Enviar e gerar"
        onCancel={() => setWarningFor(null)}
        onConfirm={() => {
          if (warningFor) {
            acknowledgeSendWarning(warningFor.id);
          }
          setWarningFor(null);
          send();
        }}
      >
        <p>
          Para gerar os itens, o programa envia a{" "}
          {warningFor ? providerLabel(warningFor.provider_type) : "este provedor"} a definição do
          construto, os exemplos de referência e as instruções deste pedido.
        </p>
        <p>Não inclua dados de participantes da pesquisa em nenhum desses campos.</p>
      </ConfirmDialog>
    </form>
  );
}
