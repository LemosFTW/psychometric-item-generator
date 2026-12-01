import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useCreateScale, useScale, useUpdateScale } from "../../hooks/useScales";
import { useNumberParam } from "../../lib/useNumberParam";
import { ScaleForm } from "./ScaleForm";

/** Nova escala (Tarefa 4, steps 1 and 2). */
export function ScaleCreatePage() {
  const navigate = useNavigate();
  const create = useCreateScale();

  return (
    <section className="page" aria-labelledby="scale-form-title">
      <PageHeader title="Nova escala" titleId="scale-form-title" />
      <ScaleForm
        submitLabel="Salvar escala"
        cancelTo="/escalas"
        busy={create.isPending}
        error={create.error}
        onSubmit={(data) =>
          create.mutate(data, { onSuccess: (scale) => void navigate(`/escalas/${scale.id}`) })
        }
      />
    </section>
  );
}

/** Editar escala. */
export function ScaleEditPage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const scale = useScale(scaleId);
  const update = useUpdateScale(scaleId);

  return (
    <section className="page" aria-labelledby="scale-form-title">
      <PageHeader title="Editar escala" titleId="scale-form-title" />
      {scale.isPending && <LoadingNotice>Carregando escala…</LoadingNotice>}
      {scale.isError && <ErrorNotice error={scale.error} />}
      {scale.data && (
        <ScaleForm
          initial={scale.data}
          submitLabel="Salvar alterações"
          cancelTo={`/escalas/${scaleId}`}
          busy={update.isPending}
          error={update.error}
          onSubmit={(data) =>
            update.mutate(data, { onSuccess: () => void navigate(`/escalas/${scaleId}`) })
          }
        />
      )}
    </section>
  );
}
