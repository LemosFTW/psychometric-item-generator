import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useCreateScale, useScale, useUpdateScale } from "../../hooks/useScales";
import { useNumberParam } from "../../lib/useNumberParam";
import { ScaleForm } from "./ScaleForm";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Nova escala (Tarefa 4, steps 1 and 2). */
export function ScaleCreatePage() {
  const navigate = useNavigate();
  const t = useT();
  const create = useCreateScale();

  return (
    <section className="page" aria-labelledby="scale-form-title">
      <PageHeader title={t.scales.newScale} titleId="scale-form-title" />
      <ScaleForm
        submitLabel={t.scales.form.saveNew}
        cancelTo={paths.scales}
        busy={create.isPending}
        error={create.error}
        onSubmit={(data) =>
          create.mutate(data, { onSuccess: (scale) => void navigate(paths.scale(scale.id)) })
        }
      />
    </section>
  );
}

/** Editar escala. */
export function ScaleEditPage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const t = useT();
  const scale = useScale(scaleId);
  const update = useUpdateScale(scaleId);

  return (
    <section className="page" aria-labelledby="scale-form-title">
      <PageHeader title={t.scales.editScale} titleId="scale-form-title" />
      {scale.isPending && <LoadingNotice>{t.scales.loading}</LoadingNotice>}
      {scale.isError && <ErrorNotice error={scale.error} />}
      {scale.data && (
        <ScaleForm
          initial={scale.data}
          submitLabel={t.scales.form.saveChanges}
          cancelTo={paths.scale(scaleId)}
          busy={update.isPending}
          error={update.error}
          onSubmit={(data) =>
            update.mutate(data, { onSuccess: () => void navigate(paths.scale(scaleId)) })
          }
        />
      )}
    </section>
  );
}
