import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstruct, useCreateConstruct, useUpdateConstruct } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { ConstructForm } from "./ConstructForm";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Novo construto (Tarefa 4, steps 3 and 4). */
export function ConstructCreatePage() {
  const scaleId = useNumberParam("scaleId");
  const navigate = useNavigate();
  const t = useT();
  const create = useCreateConstruct(scaleId);

  return (
    <section className="page" aria-labelledby="construct-form-title">
      <PageHeader title={t.constructs.newConstruct} titleId="construct-form-title" />
      <ConstructForm
        submitLabel={t.constructs.form.saveNew}
        cancelTo={paths.scale(scaleId)}
        busy={create.isPending}
        error={create.error}
        onSubmit={(data) =>
          create.mutate(data, { onSuccess: () => void navigate(paths.scale(scaleId)) })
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
  const t = useT();
  const construct = useConstruct(scaleId, constructId);
  const update = useUpdateConstruct(scaleId, constructId);
  const constructPath = paths.construct(scaleId, constructId);

  return (
    <section className="page" aria-labelledby="construct-form-title">
      <PageHeader title={t.constructs.editConstruct} titleId="construct-form-title" />
      {construct.isPending && <LoadingNotice>{t.constructs.loading}</LoadingNotice>}
      {construct.isError && <ErrorNotice error={construct.error} />}
      {construct.data && (
        <ConstructForm
          initial={construct.data}
          submitLabel={t.constructs.form.saveChanges}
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
