import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import { ConfirmDialog } from "../../components/ConfirmDialog";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { TabNav } from "../../components/TabNav";
import { useConstruct, useDeleteConstruct } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { useTrail } from "../../hooks/useTrail";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Página do construto: its actions and the tabs Lotes and Definição. */
export function ConstructPage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const navigate = useNavigate();
  const t = useT();
  const c = t.constructs;
  const trail = useTrail(scaleId);
  const construct = useConstruct(scaleId, constructId);
  const remove = useDeleteConstruct(scaleId);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (construct.isPending) {
    return <LoadingNotice>{c.loading}</LoadingNotice>;
  }
  if (construct.isError) {
    return <ErrorNotice error={construct.error} />;
  }
  const { acronym, name, accepts_batches: acceptsBatches } = construct.data;

  return (
    <section className="page" aria-labelledby="construct-title">
      <PageHeader
        title={`${acronym} – ${name}`}
        titleId="construct-title"
        context={<Breadcrumbs crumbs={trail} />}
        actions={
          <>
            {acceptsBatches ? (
              <Link className="button button-primary" to={paths.generate(scaleId, constructId)}>
                {c.generateItems}
              </Link>
            ) : (
              <button
                type="button"
                className="button button-primary"
                disabled
                aria-describedby="no-definition"
              >
                {c.generateItems}
              </button>
            )}
            <Link className="button" to={paths.editConstruct(scaleId, constructId)}>
              {c.editConstruct}
            </Link>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setConfirmingDelete(true)}
            >
              {c.deleteConstruct}
            </button>
          </>
        }
        lead={
          !acceptsBatches && (
            <p id="no-definition" className="warning-text">
              {c.noDefinitionLead}
            </p>
          )
        }
      />
      <TabNav
        label={c.sections}
        tabs={[
          { to: paths.construct(scaleId, constructId), label: c.tabBatches, end: true },
          { to: paths.constructDefinition(scaleId, constructId), label: c.tabDefinition },
        ]}
      />
      <Outlet />

      <ConfirmDialog
        open={confirmingDelete}
        title={c.deleteTitle}
        confirmLabel={c.deleteConstruct}
        danger
        busy={remove.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(constructId, {
            onSuccess: () => void navigate(paths.scale(scaleId), { replace: true }),
          })
        }
      >
        <p>{c.deleteText(name)}</p>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </section>
  );
}
