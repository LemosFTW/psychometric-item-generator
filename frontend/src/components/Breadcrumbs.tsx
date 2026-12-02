import { Link } from "react-router-dom";
import { useT } from "../i18n/messages";

export interface Crumb {
  to: string;
  label: string;
}

/**
 * Where the page sits: Escalas / scale / construct, each a link. The current page is the
 * title right below, so it is not repeated here.
 */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const t = useT();
  return (
    <nav aria-label={t.common.breadcrumbs} className="breadcrumbs">
      <ol>
        {crumbs.map((crumb) => (
          <li key={crumb.to}>
            <Link to={crumb.to}>{crumb.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
