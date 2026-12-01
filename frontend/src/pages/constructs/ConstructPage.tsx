import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import { ConfirmDialog } from "../../components/ConfirmDialog";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { TabNav } from "../../components/TabNav";
import { useConstruct, useDeleteConstruct } from "../../hooks/useConstructs";
import { useScale } from "../../hooks/useScales";
import { useNumberParam } from "../../lib/useNumberParam";

/** Página do construto: its actions and the tabs Lotes and Definição. */
export function ConstructPage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const navigate = useNavigate();
  const scale = useScale(scaleId);
  const construct = useConstruct(scaleId, constructId);
  const remove = useDeleteConstruct(scaleId);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const basePath = `/escalas/${scaleId}/construtos/${constructId}`;

  if (construct.isPending) {
    return <LoadingNotice>Carregando construto…</LoadingNotice>;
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
        context={
          <Link to={`/escalas/${scaleId}`}>{scale.data?.name ?? "Voltar para a escala"}</Link>
        }
        actions={
          <>
            {acceptsBatches ? (
              <Link className="button button-primary" to={`${basePath}/gerar`}>
                Gerar itens
              </Link>
            ) : (
              <button
                type="button"
                className="button button-primary"
                disabled
                aria-describedby="no-definition"
              >
                Gerar itens
              </button>
            )}
            <Link className="button" to={`${basePath}/editar`}>
              Editar construto
            </Link>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setConfirmingDelete(true)}
            >
              Excluir construto
            </button>
          </>
        }
        lead={
          !acceptsBatches && (
            <p id="no-definition" className="warning-text">
              Este construto ainda não tem definição. Edite o construto e preencha a definição para
              poder gerar itens.
            </p>
          )
        }
      />
      <TabNav
        label="Seções do construto"
        tabs={[
          { to: basePath, label: "Lotes", end: true },
          { to: `${basePath}/definicao`, label: "Definição" },
        ]}
      />
      <Outlet />

      <ConfirmDialog
        open={confirmingDelete}
        title="Excluir este construto?"
        confirmLabel="Excluir construto"
        danger
        busy={remove.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(constructId, {
            onSuccess: () => void navigate(`/escalas/${scaleId}`, { replace: true }),
          })
        }
      >
        <p>
          Todos os lotes e itens de “{name}” também serão excluídos. Se quiser guardar os itens,
          exporte-os antes.
        </p>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </section>
  );
}
