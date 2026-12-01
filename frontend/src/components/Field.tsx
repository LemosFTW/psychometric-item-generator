import { type ReactNode, useId } from "react";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: (ids: { inputId: string; hintId: string | undefined }) => ReactNode;
}

/** A labelled form field; the hint is tied to the input so screen readers read it too. */
export function Field({ label, hint, children }: FieldProps) {
  const inputId = useId();
  const hintId = useId();
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      {children({ inputId, hintId: hint ? hintId : undefined })}
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
