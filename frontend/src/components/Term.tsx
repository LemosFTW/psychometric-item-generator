import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { GLOSSARY, type TermId } from "../i18n/glossary";

/**
 * A "?" button next to a concept that shows its definition from the glossary (toggletip).
 * The definition opens on click, so it also works on touch screens and with the keyboard;
 * Esc or a click elsewhere closes it.
 */
export function Term({ id }: { id: TermId }) {
  const entry = GLOSSARY[id];
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointer(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="term" ref={wrapper}>
      <button
        type="button"
        className="term-button"
        aria-label={`O que é ${entry.term.toLowerCase()}?`}
        aria-expanded={open}
        aria-controls={open ? tipId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
      {open && (
        <span id={tipId} className="term-tip" role="note">
          <strong>{entry.term}.</strong> {entry.definition}
          {"example" in entry && <span className="term-example">Exemplo: {entry.example}</span>}
          <Link to={`/guia#${id}`} className="term-link">
            Ver no guia
          </Link>
        </span>
      )}
    </span>
  );
}
