import { Bubble } from "../components/Bubble";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../components/QueryNotice";
import { useConnectors } from "../hooks/useConnectors";
import { providerLabel } from "../i18n/providers";

/** Conectores: how the program reaches each language model (Tarefa 3). */
export function ConnectorsPage() {
  const connectors = useConnectors();

  return (
    <section className="page" aria-labelledby="connectors-title">
      <header className="page-header">
        <h1 id="connectors-title" className="page-title">
          Conectores
        </h1>
        <p className="page-lead">
          Um conector liga o programa a um modelo de linguagem, seja de um provedor comercial ou
          rodando no seu computador.
        </p>
      </header>

      {connectors.isPending && <LoadingNotice>Carregando conectores…</LoadingNotice>}
      {connectors.isError && <ErrorNotice error={connectors.error} />}
      {connectors.data?.length === 0 && (
        <EmptyNotice>
          Nenhum conector cadastrado. Cadastre um conector para poder gerar itens.
        </EmptyNotice>
      )}
      {connectors.data && connectors.data.length > 0 && (
        <ul className="record-list" aria-label="Conectores cadastrados">
          {connectors.data.map((connector) => (
            <li key={connector.id}>
              <span className="record-title">{connector.name}</span>
              <p className="record-meta">
                {providerLabel(connector.provider_type)}, modelo {connector.model}
              </p>
              {connector.is_default && (
                <p className="record-meta default-mark">
                  <Bubble mark="filled" /> Conector padrão
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
