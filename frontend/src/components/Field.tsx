import { type ReactNode, useId } from "react";

import type { TermId } from "../i18n/glossary";
import { Term } from "./Term";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  /** A glossary concept the field asks about; adds its "?" next to the label. */
  term?: TermId;
  children: (ids: { inputId: string; hintId: string | undefined }) => ReactNode;
}

/**
 * A labelled form field; the hint is tied to the input so screen readers read it too.
 * The "?" of `term` sits beside the label, not inside it, so clicking the label still
 * focuses the input.
 */
export function Field({ label, hint, term, children }: FieldProps) {
  const inputId = useId();
  const hintId = useId();
  return (
    <div className="field">
      {term ? (
        <span className="field-label-row">
          <label htmlFor={inputId}>{label}</label>
          <Term id={term} />
        </span>
      ) : (
        <label htmlFor={inputId}>{label}</label>
      )}
      {children({ inputId, hintId: hint ? hintId : undefined })}
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
