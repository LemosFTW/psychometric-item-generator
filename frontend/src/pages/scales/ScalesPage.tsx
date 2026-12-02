import { Link } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConnectors } from "../../hooks/useConnectors";
import { useScales } from "../../hooks/useScales";
import { languageLabel } from "../../i18n/languages";
import { GettingStarted } from "./GettingStarted";

/** Escalas: the scales being built (Tarefa 4). */
export function ScalesPage() {
  const scales = useScales();
  const connectors = useConnectors();
  // Shown until there is a connector and a scale, the two things needed to start.
  const starting =
    scales.data !== undefined &&
    connectors.data !== undefined &&
    (scales.data.length === 0 || connectors.data.length === 0);

  return (
    <section className="page" aria-labelledby="scales-title">
      <PageHeader
        title="Escalas"
        titleId="scales-title"
        term="escala"
        lead="Cada escala reúne os construtos que você quer medir. Os itens são gerados e revisados por construto."
        actions={
          <Link className="button button-primary" to="/escalas/nova">
            Nova escala
          </Link>
        }
      />

      {starting && (
        <GettingStarted
          hasConnector={connectors.data.length > 0}
          hasScale={scales.data.length > 0}
        />
      )}
      {scales.isPending && <LoadingNotice>Carregando escalas…</LoadingNotice>}
      {scales.isError && <ErrorNotice error={scales.error} />}
      {scales.data?.length === 0 && (
        <EmptyNotice>
          Nenhuma escala cadastrada. Crie a primeira escala para cadastrar os seus construtos.
        </EmptyNotice>
      )}
      {scales.data && scales.data.length > 0 && (
        <ul className="record-list" aria-label="Escalas cadastradas">
          {scales.data.map((scale) => (
            <li key={scale.id}>
              <Link className="record-title" to={`/escalas/${scale.id}`}>
                {scale.name}
              </Link>
              <p className="record-meta">Itens em {languageLabel(scale.item_language)}</p>
              {scale.description && <p className="page-lead">{scale.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
