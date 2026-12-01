import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstruct, useCreateConstruct, useUpdateConstruct } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { ConstructForm } from "./ConstructForm";

/** Novo construto (Tarefa 4, steps 3 and 4). */
export function ConstructCreatePage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const create = useCreateConstruct(scaleId);

  return (
    <section className="page" aria-labelledby="construct-form-title">
      <PageHeader title="Novo construto" titleId="construct-form-title" />
      <ConstructForm
        submitLabel="Salvar construto"
        cancelTo={`/escalas/${scaleId}`}
        busy={create.isPending}
        error={create.error}
        onSubmit={(data) =>
          create.mutate(data, { onSuccess: () => void navigate(`/escalas/${scaleId}`) })
        }
      />
    </section>
  );
}

/** Editar construto. */
export function ConstructEditPage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const navigate = useNavigate();
  const construct = useConstruct(scaleId, constructId);
  const update = useUpdateConstruct(scaleId, constructId);
  const constructPath = `/escalas/${scaleId}/construtos/${constructId}`;

  return (
    <section className="page" aria-labelledby="construct-form-title">
      <PageHeader title="Editar construto" titleId="construct-form-title" />
      {construct.isPending && <LoadingNotice>Carregando construto…</LoadingNotice>}
      {construct.isError && <ErrorNotice error={construct.error} />}
      {construct.data && (
        <ConstructForm
          initial={construct.data}
          submitLabel="Salvar alterações"
          cancelTo={constructPath}
          busy={update.isPending}
          error={update.error}
          onSubmit={(data) =>
            update.mutate(data, { onSuccess: () => void navigate(constructPath) })
          }
        />
      )}
    </section>
  );
}
