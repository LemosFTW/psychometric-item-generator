import { useState } from "react";
import { Link } from "react-router-dom";

import type { Connector } from "../../api/types";
import { Bubble } from "../../components/Bubble";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { PageHeader } from "../../components/PageHeader";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import {
  useConnectors,
  useDeleteConnector,
  useSetDefaultConnector,
  useTestConnector,
} from "../../hooks/useConnectors";
import { providerLabel } from "../../i18n/providers";
import { ConnectionResult } from "./ConnectionResult";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Conectores: how the program reaches each language model (Tarefa 3). */
export function ConnectorsPage() {
  const t = useT();
  const c = t.connectors;
  const connectors = useConnectors();
  const setDefault = useSetDefaultConnector();
  const remove = useDeleteConnector();
  const [deleting, setDeleting] = useState<Connector | null>(null);

  return (
    <section className="page" aria-labelledby="connectors-title">
      <PageHeader
        title={c.title}
        titleId="connectors-title"
        term="conector"
        lead={c.lead}
        actions={
          <Link className="button button-primary" to={paths.newConnector}>
            {c.newConnector}
          </Link>
        }
      />

      {connectors.isPending && <LoadingNotice>{c.loadingList}</LoadingNotice>}
      {connectors.isError && <ErrorNotice error={connectors.error} />}
      {setDefault.isError && <ErrorNotice error={setDefault.error} />}
      {connectors.data?.length === 0 && <EmptyNotice>{c.emptyList}</EmptyNotice>}
      {connectors.data && connectors.data.length > 0 && (
        <ul className="record-list" aria-label={c.listLabel}>
          {connectors.data.map((connector) => (
            <ConnectorRow
              key={connector.id}
              connector={connector}
              onSetDefault={() => setDefault.mutate(connector.id)}
              onDelete={() => setDeleting(connector)}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={c.deleteTitle}
        confirmLabel={c.deleteConnector}
        danger
        busy={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }
      >
        <p>{c.deleteText(deleting?.name ?? "")}</p>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </section>
  );
}

interface ConnectorRowProps {
  connector: Connector;
  onSetDefault: () => void;
  onDelete: () => void;
}

function ConnectorRow({ connector, onSetDefault, onDelete }: ConnectorRowProps) {
  const t = useT();
  const c = t.connectors;
  const test = useTestConnector();

  return (
    <li>
      <span className="record-title">{connector.name}</span>
      <p className="record-meta">
        {c.providerAndModel(providerLabel(connector.provider_type, t), connector.model)}
      </p>
      {connector.is_default && (
        <p className="record-meta default-mark">
          <Bubble mark="filled" /> {c.defaultConnector}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="button button-small"
          disabled={test.isPending}
          onClick={() => test.mutate(connector.id)}
        >
          {test.isPending ? c.testing : c.test}
        </button>
        {!connector.is_default && (
          <button type="button" className="button button-small" onClick={onSetDefault}>
            {c.makeDefault}
          </button>
        )}
        <Link className="button button-small" to={paths.editConnector(connector.id)}>
          {c.edit}
        </Link>
        <button type="button" className="button button-small button-danger" onClick={onDelete}>
          {c.delete}
        </button>
      </div>
      {test.data && <ConnectionResult result={test.data} />}
      {test.isError && <ErrorNotice error={test.error} />}
    </li>
  );
}
