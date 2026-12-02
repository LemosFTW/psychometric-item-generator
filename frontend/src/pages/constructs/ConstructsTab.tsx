import { Link } from "react-router-dom";

import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstructs } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { Term } from "../../components/Term";

/** Aba Construtos da escala (Tarefa 4, steps 3 to 5). */
export function ConstructsTab() {
  const scaleId = useNumberParam("scaleId");
  const constructs = useConstructs(scaleId);

  return (
    <section className="page" aria-labelledby="constructs-title">
      <div className="page-title-row">
        <div className="page-title-term">
          <h2 id="constructs-title" className="page-section-title">
            Construtos
          </h2>
          <Term id="construto" />
        </div>
        <Link className="button button-primary" to={`/escalas/${scaleId}/construtos/novo`}>
          Novo construto
        </Link>
      </div>
      {constructs.isPending && <LoadingNotice>Carregando construtos…</LoadingNotice>}
      {constructs.isError && <ErrorNotice error={constructs.error} />}
      {constructs.data?.length === 0 && (
        <EmptyNotice>
          Nenhum construto ainda. Cadastre cada construto que a escala mede, com sua definição.
        </EmptyNotice>
      )}
      {constructs.data && constructs.data.length > 0 && (
        <ul className="record-list" aria-label="Construtos da escala">
          {constructs.data.map((construct) => (
            <li key={construct.id}>
              <Link className="record-title" to={`/escalas/${scaleId}/construtos/${construct.id}`}>
                {construct.acronym} – {construct.name}
              </Link>
              {construct.accepts_batches ? (
                <p className="page-lead">{construct.definition}</p>
              ) : (
                <p className="warning-text">
                  Sem definição: preencha a definição para poder gerar itens.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
