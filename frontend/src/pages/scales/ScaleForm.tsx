import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Scale, ScaleInput } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";
import { ITEM_LANGUAGE_CODES, isListedLanguage, languageLabel } from "../../i18n/languages";
import { useT } from "../../i18n/messages";

const OTHER = "outro";

interface ScaleFormProps {
  initial?: Scale;
  submitLabel: string;
  cancelTo: string;
  busy: boolean;
  error: unknown;
  onSubmit: (data: ScaleInput) => void;
}

/** Name, description, objective and item language of a scale (RF01, Tarefa 4 step 2). */
export function ScaleForm({
  initial,
  submitLabel,
  cancelTo,
  busy,
  error,
  onSubmit,
}: ScaleFormProps) {
  const t = useT();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [objective, setObjective] = useState(initial?.objective ?? "");
  const [language, setLanguage] = useState(initial?.item_language ?? "pt-BR");
  // A scale saved with a code outside the list opens with "Outro" and that code typed.
  const [otherLanguage, setOtherLanguage] = useState(!isListedLanguage(language));

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ name, description, objective, item_language: language });
  }

  return (
    <form className="form" onSubmit={submit}>
      {error !== null && <ErrorNotice error={error} />}
      <Field label={t.scales.form.name}>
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
      <Field label={t.scales.form.description} hint={t.scales.form.descriptionHint}>
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        )}
      </Field>
      <Field label={t.scales.form.objective} hint={t.scales.form.objectiveHint}>
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
          />
        )}
      </Field>
      <Field label={t.scales.form.language} hint={t.scales.form.languageHint}>
        {({ inputId, hintId }) => (
          <select
            id={inputId}
            aria-describedby={hintId}
            value={otherLanguage ? OTHER : language}
            onChange={(event) => {
              const choice = event.target.value;
              setOtherLanguage(choice === OTHER);
              setLanguage(choice === OTHER ? "" : choice);
            }}
          >
            {ITEM_LANGUAGE_CODES.map((code) => (
              <option key={code} value={code}>
                {languageLabel(code, t)}
              </option>
            ))}
            <option value={OTHER}>{t.scales.form.otherLanguage}</option>
          </select>
        )}
      </Field>
      {otherLanguage && (
        <Field label={t.scales.form.languageCode} hint={t.scales.form.languageCodeHint}>
          {({ inputId, hintId }) => (
            <input
              id={inputId}
              aria-describedby={hintId}
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              required
              maxLength={50}
            />
          )}
        </Field>
      )}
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
