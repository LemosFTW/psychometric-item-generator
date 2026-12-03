import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { Connector } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Field } from "../../components/Field";
import { PageHeader } from "../../components/PageHeader";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useStartBatch } from "../../hooks/useBatches";
import { useConnectors } from "../../hooks/useConnectors";
import { providerLabel } from "../../i18n/providers";
import { acknowledgeSendWarning, needsSendWarning } from "../../lib/externalProviders";
import { useNumberParam } from "../../lib/useNumberParam";
import { type FormState, toBatchInput } from "./batchForm";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { useTrail } from "../../hooks/useTrail";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Gerar itens (Tarefa 5): the batch request form. */
export function GeneratePage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const t = useT();
  const g = t.batches.generate;
  const connectors = useConnectors();
  const constructPath = paths.construct(scaleId, constructId);
  const trail = useTrail(scaleId, constructId);

  return (
    <section className="page" aria-labelledby="generate-title">
      <PageHeader
        title={g.title}
        titleId="generate-title"
        context={<Breadcrumbs crumbs={trail} />}
        lead={g.lead}
      />
      {connectors.isPending && <LoadingNotice>{g.loadingConnectors}</LoadingNotice>}
      {connectors.isError && <ErrorNotice error={connectors.error} />}
      {connectors.data?.length === 0 && <EmptyNotice>{g.noConnectors}</EmptyNotice>}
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
  const t = useT();
  const g = t.batches.generate;
  const start = useStartBatch(scaleId, constructId);
  const defaultConnector = connectors.find((connector) => connector.is_default) ?? connectors[0];
  const [form, setForm] = useState<FormState>({
    count: 10,
    reversedPercent: 0,
    connectorId: defaultConnector?.id ?? null,
    instructions: "",
  });
  const [warningFor, setWarningFor] = useState<Connector | null>(null);
  const chosen = connectors.find((connector) => connector.id === form.connectorId);

  function update<Key extends keyof FormState>(key: Key, value: FormState[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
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
        <Field label={g.count} hint={g.countHint}>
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
        <Field label={g.reversed} term="invertido" hint={g.reversedHint}>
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
      <Field label={g.connector} term="conector">
        {({ inputId }) => (
          <select
            id={inputId}
            value={form.connectorId ?? ""}
            onChange={(event) => update("connectorId", Number(event.target.value))}
          >
            {connectors.map((connector) => (
              <option key={connector.id} value={connector.id}>
                {connector.name} ({providerLabel(connector.provider_type, t)}, {connector.model})
                {connector.is_default ? g.defaultSuffix : ""}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label={g.instructions} hint={g.instructionsHint}>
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
          {g.submit}
        </button>
        <Link className="button" to={cancelTo}>
          {t.common.cancel}
        </Link>
      </div>

      <ConfirmDialog
        open={warningFor !== null}
        title={g.warningTitle}
        confirmLabel={g.warningConfirm}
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
          {g.warningSends(warningFor ? providerLabel(warningFor.provider_type, t) : g.thisProvider)}
        </p>
        <p>{g.warningNoParticipants}</p>
      </ConfirmDialog>
    </form>
  );
}
