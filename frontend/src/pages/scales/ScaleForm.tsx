import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Scale, ScaleInput } from "../../api/types";
import { Field } from "../../components/Field";
import { ErrorNotice } from "../../components/QueryNotice";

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
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [objective, setObjective] = useState(initial?.objective ?? "");
  const [language, setLanguage] = useState(initial?.item_language ?? "pt-BR");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ name, description, objective, item_language: language });
  }

  return (
    <form className="form" onSubmit={submit}>
      {error !== null && <ErrorNotice error={error} />}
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
      <Field label="Descrição" hint="Opcional.">
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        )}
      </Field>
      <Field label="Objetivo" hint="Opcional. O que a escala pretende medir e com quem.">
        {({ inputId, hintId }) => (
          <textarea
            id={inputId}
            aria-describedby={hintId}
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
          />
        )}
      </Field>
      <Field
        label="Idioma dos itens"
        hint="Os itens são gerados neste idioma, por exemplo pt-BR, en ou es."
      >
        {({ inputId, hintId }) => (
          <input
            id={inputId}
            aria-describedby={hintId}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            required
            maxLength={50}
            list="item-languages"
          />
        )}
      </Field>
      <datalist id="item-languages">
        <option value="pt-BR" />
        <option value="en" />
        <option value="es" />
      </datalist>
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
