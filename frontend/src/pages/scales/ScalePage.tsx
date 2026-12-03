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
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Página da escala: its data, its actions and the tabs Construtos and Itens. */
export function ScalePage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const t = useT();
  const scale = useScale(scaleId);
  const remove = useDeleteScale();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (scale.isPending) {
    return <LoadingNotice>{t.scales.loading}</LoadingNotice>;
  }
  if (scale.isError) {
    return <ErrorNotice error={scale.error} />;
  }

  return (
    <section className="page" aria-labelledby="scale-title">
      <PageHeader
        title={scale.data.name}
        titleId="scale-title"
        context={<Breadcrumbs crumbs={[{ to: paths.scales, label: t.common.nav.scales }]} />}
        lead={
          <>
            {scale.data.objective && <p>{scale.data.objective}</p>}
            <p className="record-meta">
              {t.scales.itemsIn(languageLabel(scale.data.item_language, t))}
            </p>
          </>
        }
        actions={
          <>
            <button type="button" className="button" onClick={() => setExporting(true)}>
              {t.scales.export}
            </button>
            <Link className="button" to={paths.editScale(scaleId)}>
              {t.scales.editScale}
            </Link>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setConfirmingDelete(true)}
            >
              {t.scales.deleteScale}
            </button>
          </>
        }
      />
      <TabNav
        label={t.scales.sections}
        tabs={[
          { to: paths.scale(scaleId), label: t.scales.tabConstructs, end: true },
          { to: paths.scaleItems(scaleId), label: t.scales.tabItems },
        ]}
      />
      <Outlet />

      <ExportDialog scaleId={scaleId} open={exporting} onClose={() => setExporting(false)} />
      <ConfirmDialog
        open={confirmingDelete}
        title={t.scales.deleteTitle}
        confirmLabel={t.scales.deleteScale}
        danger
        busy={remove.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(scaleId, {
            onSuccess: () => void navigate(paths.scales, { replace: true }),
          })
        }
      >
        <p>{t.scales.deleteText(scale.data.name)}</p>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </section>
  );
}
