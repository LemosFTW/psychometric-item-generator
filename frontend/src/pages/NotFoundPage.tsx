import { Link } from "react-router-dom";

import { useT } from "../i18n/messages";
import { paths } from "../app/paths";

/** Shown for an address that matches no page. */
export function NotFoundPage() {
  const t = useT();
  return (
    <section className="page" aria-labelledby="not-found-title">
      <header className="page-header">
        <h1 id="not-found-title" className="page-title">
          {t.common.notFound.title}
        </h1>
        <p className="page-lead">
          {t.common.notFound.text} <Link to={paths.scales}>{t.common.notFound.link}</Link>
        </p>
      </header>
    </section>
  );
}
