import { useEffect, useId, useRef, useState } from "react";
import { useT } from "../i18n/messages";

interface Choice {
  value: number;
  label: string;
}

interface ChoiceDialogProps {
  open: boolean;
  title: string;
  label: string;
  choices: Choice[];
  confirmLabel: string;
  emptyText: string;
  onConfirm: (value: number) => void;
  onCancel: () => void;
}

/** Asks the user to pick one option from a list, then confirm (move, mark duplicate). */
export function ChoiceDialog(props: ChoiceDialogProps) {
  const { open, title, label, choices, confirmLabel, emptyText, onConfirm, onCancel } = props;
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const selectId = useId();
  const [value, setValue] = useState<number | null>(null);
  const selected = value ?? choices[0]?.value ?? null;

  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    } else if (!open && dialog.current?.open) {
      dialog.current.close();
    }
  }, [open]);

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby={titleId} onCancel={onCancel}>
      <h2 id={titleId} className="dialog-title">
        {title}
      </h2>
      <div className="dialog-body field">
        {choices.length === 0 ? (
          <p>{emptyText}</p>
        ) : (
          <>
            <label htmlFor={selectId}>{label}</label>
            <select
              id={selectId}
              value={selected ?? ""}
              onChange={(event) => setValue(Number(event.target.value))}
            >
              {choices.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      <div className="actions">
        <button
          type="button"
          className="button button-primary"
          disabled={selected === null}
          onClick={() => selected !== null && onConfirm(selected)}
        >
          {confirmLabel}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          {t.common.cancel}
        </button>
      </div>
    </dialog>
  );
}
