import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstruct } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";

/** Aba Definição: what the prompts are built from (RF02). */
export function DefinitionTab() {
  const construct = useConstruct(useNumberParam("scaleId"), useNumberParam("constructId"));

  if (construct.isPending) {
    return <LoadingNotice>Carregando definição…</LoadingNotice>;
  }
  if (construct.isError) {
    return <ErrorNotice error={construct.error} />;
  }
  const { definition, reference_examples: examples, item_referent: referent } = construct.data;

  return (
    <dl className="definition">
      <dt>Definição</dt>
      <dd>{definition ?? "Ainda não preenchida."}</dd>
      <dt>Exemplos de referência</dt>
      <dd>
        {examples.length > 0 ? (
          <ul>
            {examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        ) : (
          "Nenhum."
        )}
      </dd>
      <dt>A quem os itens se referem</dt>
      <dd>{referent ?? "Não informado."}</dd>
    </dl>
  );
}
