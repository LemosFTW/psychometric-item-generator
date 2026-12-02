import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstruct } from "../../hooks/useConstructs";
import { useNumberParam } from "../../lib/useNumberParam";
import { useT } from "../../i18n/messages";

/** Aba Definição: what the prompts are built from (RF02). */
export function DefinitionTab() {
  const t = useT();
  const d = t.constructs.definitionTab;
  const construct = useConstruct(useNumberParam("scaleId"), useNumberParam("constructId"));

  if (construct.isPending) {
    return <LoadingNotice>{d.loading}</LoadingNotice>;
  }
  if (construct.isError) {
    return <ErrorNotice error={construct.error} />;
  }
  const { definition, reference_examples: examples, item_referent: referent } = construct.data;

  return (
    <dl className="definition">
      <dt>{d.definition}</dt>
      <dd>{definition ?? d.notFilled}</dd>
      <dt>{d.examples}</dt>
      <dd>
        {examples.length > 0 ? (
          <ul>
            {examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        ) : (
          d.none
        )}
      </dd>
      <dt>{d.referent}</dt>
      <dd>{referent ? (t.common.referents[referent] ?? referent) : d.notInformed}</dd>
    </dl>
  );
}
