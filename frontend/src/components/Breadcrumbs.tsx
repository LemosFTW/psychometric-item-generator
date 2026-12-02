import { Link } from "react-router-dom";

export interface Crumb {
  to: string;
  label: string;
}

/**
 * Where the page sits: Escalas / scale / construct, each a link. The current page is the
 * title right below, so it is not repeated here.
 */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Caminho" className="breadcrumbs">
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
