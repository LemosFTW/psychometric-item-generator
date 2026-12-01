import { Link } from "react-router-dom";

/** Shown for an address that matches no page. */
export function NotFoundPage() {
  return (
    <section className="page" aria-labelledby="not-found-title">
      <header className="page-header">
        <h1 id="not-found-title" className="page-title">
          Página não encontrada
        </h1>
        <p className="page-lead">
          O endereço não corresponde a nenhuma página. <Link to="/escalas">Ir para Escalas</Link>
        </p>
      </header>
    </section>
  );
}
