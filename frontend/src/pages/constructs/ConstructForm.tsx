import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Construct, ConstructInput } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";
import { REFERENT_OPTIONS } from "../../i18n/labels";

const OTHER = "outro";

interface ConstructFormProps {
  initial?: Construct;
  submitLabel: string;
  cancelTo: string;
  busy: boolean;
  error: unknown;
  onSubmit: (data: ConstructInput) => void;
}

/** Name, acronym, definition, reference items and referent of a construct (RF02). */
export function ConstructForm(props: ConstructFormProps) {
  const { initial, submitLabel, cancelTo, busy, error, onSubmit } = props;
  const initialReferent = initial?.item_referent ?? "";
  const knownReferent = REFERENT_OPTIONS.some((option) => option.value === initialReferent);
  const [name, setName] = useState(initial?.name ?? "");
  const [acronym, setAcronym] = useState(initial?.acronym ?? "");
  const [definition, setDefinition] = useState(initial?.definition ?? "");
  const [examples, setExamples] = useState(initial?.reference_examples.join("\n") ?? "");
  const [referent, setReferent] = useState(
    knownReferent || !initialReferent ? initialReferent : OTHER,
  );
  const [otherReferent, setOtherReferent] = useState(knownReferent ? "" : initialReferent);

  /**
   * Turn the form into the API's data.
   *
   * Steps:
   *   1. Split the reference items, one per line, dropping empty lines.
   *   2. Take the referent from the list, or the text typed when "Outro" is chosen.
   *   3. Send the construct; the server trims texts and upper-cases the acronym.
   */
  function submit(event: FormEvent) {
    event.preventDefault();
    // 1.
    const referenceExamples = examples
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    // 2.
    const itemReferent = referent === OTHER ? otherReferent : referent;
    // 3.
    onSubmit({
      name,
      acronym,
      definition,
      reference_examples: referenceExamples,
      item_referent: itemReferent,
    });
  }

  return (
    <form className="form" onSubmit={submit}>
      {error !== null && <ErrorNotice error={error} />}
      <div className="field-row">
        <Field label="Nome">
          {({ inputId }) => (
            <input
              id={inputId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={200}
            />
          )}
        </Field>
        <Field
          label="Sigla"
          term="sigla"
          hint="Letras e números. Forma os códigos dos itens, como AE01."
        >
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              value={acronym}
              onChange={(event) => setAcronym(event.target.value.toUpperCase())}
              required
              maxLength={20}
              pattern="[A-Za-z0-9]+"
            />
          )}
        </Field>
      </div>
      <Field
        label="Definição"
        term="definicao"
        hint="Sem definição o construto é salvo, mas ainda não pode receber lotes."
      >
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={definition}
            onChange={(event) => setDefinition(event.target.value)}
          />
        )}
      </Field>
      <Field
        label="Exemplos de referência"
        term="exemplos"
        hint="Opcional. Um por linha: itens de escalas publicadas ou frases-modelo que mostram o tom e o tamanho esperados."
      >
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={examples}
            onChange={(event) => setExamples(event.target.value)}
          />
        )}
      </Field>
      <div className="field-row">
        <Field label="A quem os itens se referem" term="referente" hint="Opcional.">
          {({ inputId, hintId }) => (
            <select
              id={inputId}
              aria-describedby={hintId}
              value={referent}
              onChange={(event) => setReferent(event.target.value)}
            >
              <option value="">Não informado</option>
              {REFERENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              <option value={OTHER}>Outro</option>
            </select>
          )}
        </Field>
        {referent === OTHER && (
          <Field label="Outro referente">
            {({ inputId }) => (
              <input
                id={inputId}
                value={otherReferent}
                onChange={(event) => setOtherReferent(event.target.value)}
                required
                maxLength={200}
              />
            )}
          </Field>
        )}
      </div>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {submitLabel}
        </button>
        <Link className="button" to={cancelTo}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
