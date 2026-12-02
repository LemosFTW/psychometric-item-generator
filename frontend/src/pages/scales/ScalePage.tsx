import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import { ConfirmDialog } from "../../components/ConfirmDialog";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { TabNav } from "../../components/TabNav";
import { useDeleteScale, useScale } from "../../hooks/useScales";
import { useNumberParam } from "../../lib/useNumberParam";
import { ExportDialog } from "./ExportDialog";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { languageLabel } from "../../i18n/languages";

/** Página da escala: its data, its actions and the tabs Construtos and Itens. */
export function ScalePage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const scale = useScale(scaleId);
  const remove = useDeleteScale();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (scale.isPending) {
    return <LoadingNotice>Carregando escala…</LoadingNotice>;
  }
  if (scale.isError) {
    return <ErrorNotice error={scale.error} />;
  }

  return (
    <section className="page" aria-labelledby="scale-title">
      <PageHeader
        title={scale.data.name}
        titleId="scale-title"
        context={<Breadcrumbs crumbs={[{ to: "/escalas", label: "Escalas" }]} />}
        lead={
          <>
            {scale.data.objective && <p>{scale.data.objective}</p>}
            <p className="record-meta">Itens em {languageLabel(scale.data.item_language)}</p>
          </>
        }
        actions={
          <>
            <button type="button" className="button" onClick={() => setExporting(true)}>
              Exportar
            </button>
            <Link className="button" to={`/escalas/${scaleId}/editar`}>
              Editar escala
            </Link>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setConfirmingDelete(true)}
            >
              Excluir escala
            </button>
          </>
        }
      />
      <TabNav
        label="Seções da escala"
        tabs={[
          { to: `/escalas/${scaleId}`, label: "Construtos", end: true },
          { to: `/escalas/${scaleId}/itens`, label: "Itens" },
        ]}
      />
      <Outlet />

      <ExportDialog scaleId={scaleId} open={exporting} onClose={() => setExporting(false)} />
      <ConfirmDialog
        open={confirmingDelete}
        title="Excluir esta escala?"
        confirmLabel="Excluir escala"
        danger
        busy={remove.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(scaleId, { onSuccess: () => void navigate("/escalas", { replace: true }) })
        }
      >
        <p>
          Todos os construtos, lotes e itens de “{scale.data.name}” também serão excluídos. Se
          quiser guardar os itens, exporte-os antes.
        </p>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </section>
  );
}
