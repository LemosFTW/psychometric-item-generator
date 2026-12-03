import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import {
  useConnector,
  useCreateConnector,
  useProviders,
  useUpdateConnector,
} from "../../hooks/useConnectors";
import { useNumberParam } from "../../lib/useNumberParam";
import { ConnectorForm } from "./ConnectorForm";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Novo conector (Tarefa 3). */
export function ConnectorCreatePage() {
  const navigate = useNavigate();
  const providers = useProviders();
  const t = useT();
  const create = useCreateConnector();

  return (
    <section className="page" aria-labelledby="connector-form-title">
      <PageHeader title={t.connectors.newConnector} titleId="connector-form-title" />
      {providers.isPending && <LoadingNotice>{t.connectors.loadingProviders}</LoadingNotice>}
      {providers.isError && <ErrorNotice error={providers.error} />}
      {providers.data && (
        <ConnectorForm
          providers={providers.data}
          submitLabel={t.connectors.form.saveNew}
          busy={create.isPending}
          error={create.error}
          onSubmit={(data) =>
            create.mutate(data, { onSuccess: () => void navigate(paths.connectors) })
          }
        />
      )}
    </section>
  );
}

/** Editar conector. */
export function ConnectorEditPage() {
  const connectorId = useNumberParam("connectorId");
  const navigate = useNavigate();
  const providers = useProviders();
  const connector = useConnector(connectorId);
  const t = useT();
  const update = useUpdateConnector(connectorId);
  const loading = providers.isPending || connector.isPending;

  return (
    <section className="page" aria-labelledby="connector-form-title">
      <PageHeader title={t.connectors.editConnector} titleId="connector-form-title" />
      {loading && <LoadingNotice>{t.connectors.loading}</LoadingNotice>}
      {providers.isError && <ErrorNotice error={providers.error} />}
      {connector.isError && <ErrorNotice error={connector.error} />}
      {providers.data && connector.data && (
        <ConnectorForm
          providers={providers.data}
          initial={connector.data}
          submitLabel={t.connectors.form.saveChanges}
          busy={update.isPending}
          error={update.error}
          onSubmit={(data) =>
            update.mutate(data, { onSuccess: () => void navigate(paths.connectors) })
          }
        />
      )}
    </section>
  );
}
