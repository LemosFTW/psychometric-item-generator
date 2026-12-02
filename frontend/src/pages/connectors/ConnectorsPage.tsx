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

/** Conectores: how the program reaches each language model (Tarefa 3). */
export function ConnectorsPage() {
  const connectors = useConnectors();
  const setDefault = useSetDefaultConnector();
  const remove = useDeleteConnector();
  const [deleting, setDeleting] = useState<Connector | null>(null);

  return (
    <section className="page" aria-labelledby="connectors-title">
      <PageHeader
        title="Conectores"
        titleId="connectors-title"
        term="conector"
        lead="Um conector liga o programa a um modelo de linguagem, seja de um provedor comercial ou rodando no seu computador."
        actions={
          <Link className="button button-primary" to="/conectores/novo">
            Novo conector
          </Link>
        }
      />

      {connectors.isPending && <LoadingNotice>Carregando conectores…</LoadingNotice>}
      {connectors.isError && <ErrorNotice error={connectors.error} />}
      {setDefault.isError && <ErrorNotice error={setDefault.error} />}
      {connectors.data?.length === 0 && (
        <EmptyNotice>
          Nenhum conector cadastrado. Cadastre um conector para poder gerar itens.
        </EmptyNotice>
      )}
      {connectors.data && connectors.data.length > 0 && (
        <ul className="record-list" aria-label="Conectores cadastrados">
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
        title="Excluir este conector?"
        confirmLabel="Excluir conector"
        danger
        busy={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }
      >
        <p>
          Os lotes gerados com “{deleting?.name}” continuam no histórico, com o modelo que usaram. A
          chave de API salva é apagada.
        </p>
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
  const test = useTestConnector();

  return (
    <li>
      <span className="record-title">{connector.name}</span>
      <p className="record-meta">
        {providerLabel(connector.provider_type)}, modelo {connector.model}
      </p>
      {connector.is_default && (
        <p className="record-meta default-mark">
          <Bubble mark="filled" /> Conector padrão
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="button button-small"
          disabled={test.isPending}
          onClick={() => test.mutate(connector.id)}
        >
          {test.isPending ? "Testando…" : "Testar conexão"}
        </button>
        {!connector.is_default && (
          <button type="button" className="button button-small" onClick={onSetDefault}>
            Definir como padrão
          </button>
        )}
        <Link className="button button-small" to={`/conectores/${connector.id}/editar`}>
          Editar
        </Link>
        <button type="button" className="button button-small button-danger" onClick={onDelete}>
          Excluir
        </button>
      </div>
      {test.data && <ConnectionResult result={test.data} />}
      {test.isError && <ErrorNotice error={test.error} />}
    </li>
  );
}
