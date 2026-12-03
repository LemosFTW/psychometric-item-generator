import { Link } from "react-router-dom";

import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstructs } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { Term } from "../../components/Term";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Aba Construtos da escala (Tarefa 4, steps 3 to 5). */
export function ConstructsTab() {
  const scaleId = useNumberParam("scaleId");
  const c = useT().constructs;
  const constructs = useConstructs(scaleId);

  return (
    <section className="page" aria-labelledby="constructs-title">
      <div className="page-title-row">
        <div className="page-title-term">
          <h2 id="constructs-title" className="page-section-title">
            {c.listTitle}
          </h2>
          <Term id="construto" />
        </div>
        <Link className="button button-primary" to={paths.newConstruct(scaleId)}>
          {c.newConstruct}
        </Link>
      </div>
      {constructs.isPending && <LoadingNotice>{c.loadingList}</LoadingNotice>}
      {constructs.isError && <ErrorNotice error={constructs.error} />}
      {constructs.data?.length === 0 && <EmptyNotice>{c.emptyList}</EmptyNotice>}
      {constructs.data && constructs.data.length > 0 && (
        <ul className="record-list" aria-label={c.listLabel}>
          {constructs.data.map((construct) => (
            <li key={construct.id}>
              <Link className="record-title" to={paths.construct(scaleId, construct.id)}>
                {construct.acronym} – {construct.name}
              </Link>
              {construct.accepts_batches ? (
                <p className="page-lead">{construct.definition}</p>
              ) : (
                <p className="warning-text">{c.withoutDefinition}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
