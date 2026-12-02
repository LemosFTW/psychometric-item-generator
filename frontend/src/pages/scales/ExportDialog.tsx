import { useEffect, useRef, useState } from "react";

import { exportUrl } from "../../api/exports";
import type { ExportFormat, ExportScope } from "../../api/types";
import { useT } from "../../i18n/messages";

interface ExportDialogProps {
  scaleId: number;
  open: boolean;
  onClose: () => void;
}

/**
 * Exportar (Tarefa 8): choose the content and the file format, then download. The download
 * is a plain link to the API, so the browser saves the file with the server's file name.
 */
export function ExportDialog({ scaleId, open, onClose }: ExportDialogProps) {
  const t = useT();
  const e = t.scales.exportDialog;
  const dialog = useRef<HTMLDialogElement>(null);
  const [scope, setScope] = useState<ExportScope>("approved");
  const [format, setFormat] = useState<ExportFormat>("xlsx");

  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    } else if (!open && dialog.current?.open) {
      dialog.current.close();
    }
  }, [open]);

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="export-title" onCancel={onClose}>
      <h2 id="export-title" className="dialog-title">
        {e.title}
      </h2>
      <div className="dialog-body form">
        <fieldset>
          <legend>{e.content}</legend>
          <label className="choice">
            <input
              type="radio"
              name="export-scope"
              checked={scope === "approved"}
              onChange={() => setScope("approved")}
            />
            {e.approvedOnly}
          </label>
          <label className="choice">
            <input
              type="radio"
              name="export-scope"
              checked={scope === "all"}
              onChange={() => setScope("all")}
            />
            {e.allWithStatus}
          </label>
        </fieldset>
        <fieldset>
          <legend>{e.fileFormat}</legend>
          <label className="choice">
            <input
              type="radio"
              name="export-format"
              checked={format === "xlsx"}
              onChange={() => setFormat("xlsx")}
            />
            {e.xlsx}
          </label>
          <label className="choice">
            <input
              type="radio"
              name="export-format"
              checked={format === "csv"}
              onChange={() => setFormat("csv")}
            />
            {e.csv}
          </label>
        </fieldset>
        <p className="field-hint">{e.columns}</p>
      </div>
      <div className="actions">
        <a className="button button-primary" href={exportUrl(scaleId, format, scope)} download>
          {e.download}
        </a>
        <button type="button" className="button" onClick={onClose}>
          {e.close}
        </button>
      </div>
    </dialog>
  );
}
