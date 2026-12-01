import { EmptyNotice, ErrorNotice, LoadingNotice } from "../components/QueryNotice";
import { useScales } from "../hooks/useScales";

/** Escalas: the scales being built (Tarefa 4). */
export function ScalesPage() {
  const scales = useScales();

  return (
    <section className="page" aria-labelledby="scales-title">
      <header className="page-header">
        <h1 id="scales-title" className="page-title">
          Escalas
        </h1>
        <p className="page-lead">
          Cada escala reúne os construtos que você quer medir. Os itens são gerados e revisados por
          construto.
        </p>
      </header>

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
              <span className="record-title">{scale.name}</span>
              <p className="record-meta">Itens em {scale.item_language}</p>
              {scale.description && <p className="page-lead">{scale.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
