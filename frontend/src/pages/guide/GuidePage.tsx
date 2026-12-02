import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { GLOSSARY, type TermId } from "../../i18n/glossary";

interface Step {
  title: string;
  text: string;
  /** Where in the program the step is done, when there is a fixed place. */
  link?: { to: string; label: string };
}

/** The work, in the order it is done: from the connector to the expert panel. */
const STEPS: Step[] = [
  {
    title: "Cadastre um conector",
    text: "Escolha o provedor do modelo de linguagem, informe o modelo e, se ele pedir, a chave de API. Use Testar conexão para conferir antes de gerar.",
    link: { to: "/conectores/novo", label: "Novo conector" },
  },
  {
    title: "Crie a escala",
    text: "Dê um nome, descreva o objetivo e escolha o idioma em que os itens serão escritos.",
    link: { to: "/escalas/nova", label: "Nova escala" },
  },
  {
    title: "Cadastre os construtos, com suas definições",
    text: "Para cada construto da escala, informe o nome, a sigla e a definição teórica. Exemplos de referência e o referente são opcionais, mas ajudam o modelo a acertar o tom.",
  },
  {
    title: "Gere lotes de itens",
    text: "Na página do construto, use Gerar itens: escolha quantos itens quer, quantos invertidos e o formato de resposta. Lotes de 10 a 20 itens costumam funcionar melhor.",
  },
  {
    title: "Revise os itens",
    text: "Na aba Itens da escala, aprove, descarte, edite, marque duplicados ou mova itens de construto. Pelo teclado a revisão fica rápida: ↑ e ↓ andam entre os itens, A aprova e D descarta.",
  },
  {
    title: "Compare lotes, se quiser",
    text: "Na aba Lotes do construto, marque dois lotes para vê-los lado a lado, por exemplo para comparar modelos ou temperaturas, e marcar itens que se repetem entre eles.",
  },
  {
    title: "Exporte para o painel de especialistas",
    text: "Na página da escala, use Exportar para baixar os itens aprovados (ou todos) em XLSX ou CSV.",
  },
];

const TERM_IDS = Object.keys(GLOSSARY) as TermId[];

/** Guia: how the program is used, step by step, and what each concept means. */
export function GuidePage() {
  const { hash } = useLocation();

  // A link such as /guia#invertido opens the page at that concept.
  useEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    }
  }, [hash]);

  return (
    <section className="page guide" aria-labelledby="guide-title">
      <PageHeader
        title="Guia"
        titleId="guide-title"
        lead="Como o programa ajuda a escrever os itens de uma escala, do primeiro conector até o material para o painel de especialistas."
      />

      <section className="page-section" aria-labelledby="steps-title">
        <h2 id="steps-title" className="page-section-title">
          Passo a passo
        </h2>
        <ol className="guide-steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3 className="guide-step-title">{step.title}</h3>
              <p>{step.text}</p>
              {step.link && (
                <Link className="button button-small" to={step.link.to}>
                  {step.link.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
        <p className="notice">
          Os itens gerados são rascunhos. Eles não substituem a definição teórica dos construtos, a
          sua revisão, a avaliação por especialistas nem as análises psicométricas. Ao usar um
          provedor externo, não inclua dados de participantes da pesquisa.
        </p>
      </section>

      <section className="page-section" aria-labelledby="glossary-title">
        <h2 id="glossary-title" className="page-section-title">
          Glossário
        </h2>
        <dl className="glossary">
          {TERM_IDS.map((id) => {
            const entry: { term: string; definition: string; example?: string } = GLOSSARY[id];
            return (
              <div key={id} id={id} className="glossary-entry" tabIndex={-1}>
                <dt>{entry.term}</dt>
                <dd>
                  <p>{entry.definition}</p>
                  {entry.example && <p className="term-example">Exemplo: {entry.example}</p>}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>
    </section>
  );
}
