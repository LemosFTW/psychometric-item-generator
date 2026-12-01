import { useEffect, useRef, useState } from "react";

import { exportUrl } from "../../api/exports";
import type { ExportFormat, ExportScope } from "../../api/types";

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
        Exportar itens
      </h2>
      <div className="dialog-body form">
        <fieldset>
          <legend>Conteúdo</legend>
          <label className="choice">
            <input
              type="radio"
              name="export-scope"
              checked={scope === "approved"}
              onChange={() => setScope("approved")}
            />
            Apenas aprovados
          </label>
          <label className="choice">
            <input
              type="radio"
              name="export-scope"
              checked={scope === "all"}
              onChange={() => setScope("all")}
            />
            Todos, com a situação de cada item
          </label>
        </fieldset>
        <fieldset>
          <legend>Formato do arquivo</legend>
          <label className="choice">
            <input
              type="radio"
              name="export-format"
              checked={format === "xlsx"}
              onChange={() => setFormat("xlsx")}
            />
            XLSX, para abrir numa planilha
          </label>
          <label className="choice">
            <input
              type="radio"
              name="export-format"
              checked={format === "csv"}
              onChange={() => setFormat("csv")}
            />
            CSV, para R, Python ou ferramentas de formulário
          </label>
        </fieldset>
        <p className="field-hint">
          O arquivo traz código, construto, texto, invertido, formato de resposta e lote de origem
          de cada item. Chaves de API e prompts não fazem parte da exportação.
        </p>
      </div>
      <div className="actions">
        <a className="button button-primary" href={exportUrl(scaleId, format, scope)} download>
          Baixar
        </a>
        <button type="button" className="button" onClick={onClose}>
          Fechar
        </button>
      </div>
    </dialog>
  );
}
