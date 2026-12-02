import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Construct, ConstructInput } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";
import { useT } from "../../i18n/messages";

const OTHER = "outro";

/** Who the items refer to (RF02); stored as these words, which the prompt receives. */
const REFERENTS = ["indivíduo", "grupo", "organização"];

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
  const t = useT();
  const f = t.constructs.form;
  const initialReferent = initial?.item_referent ?? "";
  const knownReferent = REFERENTS.includes(initialReferent);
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
        <Field label={f.name}>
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
        <Field label={f.acronym} term="sigla" hint={f.acronymHint}>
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
      <Field label={f.definition} term="definicao" hint={f.definitionHint}>
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={definition}
            onChange={(event) => setDefinition(event.target.value)}
          />
        )}
      </Field>
      <Field label={f.examples} term="exemplos" hint={f.examplesHint}>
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
        <Field label={f.referent} term="referente" hint={f.referentHint}>
          {({ inputId, hintId }) => (
            <select
              id={inputId}
              aria-describedby={hintId}
              value={referent}
              onChange={(event) => setReferent(event.target.value)}
            >
              <option value="">{f.notInformed}</option>
              {REFERENTS.map((value) => (
                <option key={value} value={value}>
                  {t.common.referents[value] ?? value}
                </option>
              ))}
              <option value={OTHER}>{f.other}</option>
            </select>
          )}
        </Field>
        {referent === OTHER && (
          <Field label={f.otherReferent}>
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
          {t.common.cancel}
        </Link>
      </div>
    </form>
  );
}
