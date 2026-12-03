import { Link } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConnectors } from "../../hooks/useConnectors";
import { useScales } from "../../hooks/useScales";
import { languageLabel } from "../../i18n/languages";
import { GettingStarted } from "./GettingStarted";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Escalas: the scales being built (Tarefa 4). */
export function ScalesPage() {
  const t = useT();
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
        title={t.scales.listTitle}
        titleId="scales-title"
        term="escala"
        lead={t.scales.listLead}
        actions={
          <Link className="button button-primary" to={paths.newScale}>
            {t.scales.newScale}
          </Link>
        }
      />

      {starting && (
        <GettingStarted
          hasConnector={connectors.data.length > 0}
          hasScale={scales.data.length > 0}
        />
      )}
      {scales.isPending && <LoadingNotice>{t.scales.loadingList}</LoadingNotice>}
      {scales.isError && <ErrorNotice error={scales.error} />}
      {scales.data?.length === 0 && <EmptyNotice>{t.scales.emptyList}</EmptyNotice>}
      {scales.data && scales.data.length > 0 && (
        <ul className="record-list" aria-label={t.scales.listLabel}>
          {scales.data.map((scale) => (
            <li key={scale.id}>
              <Link className="record-title" to={paths.scale(scale.id)}>
                {scale.name}
              </Link>
              <p className="record-meta">
                {t.scales.itemsIn(languageLabel(scale.item_language, t))}
              </p>
              {scale.description && <p className="page-lead">{scale.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
