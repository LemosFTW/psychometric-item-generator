import { Link } from "react-router-dom";

import { Bubble } from "../../components/Bubble";

interface GettingStartedProps {
  hasConnector: boolean;
  hasScale: boolean;
}

/**
 * Primeiros passos: what is still missing before the first items can be generated, shown
 * while the program is empty. Each step is a bubble, filled once it is done.
 */
export function GettingStarted({ hasConnector, hasScale }: GettingStartedProps) {
  const steps = [
    {
      done: hasConnector,
      text: "Cadastre um conector, a ligação com o modelo de linguagem que vai escrever os itens.",
      link: { to: "/conectores/novo", label: "Novo conector" },
    },
    {
      done: hasScale,
      text: "Crie uma escala e, dentro dela, os construtos que ela mede, com suas definições.",
      link: { to: "/escalas/nova", label: "Nova escala" },
    },
    {
      done: false,
      text: "Na página de cada construto, gere lotes de itens e depois revise-os na aba Itens.",
    },
  ];

  return (
    <section className="getting-started" aria-labelledby="getting-started-title">
      <h2 id="getting-started-title" className="page-section-title">
        Primeiros passos
      </h2>
      <ol>
        {steps.map((step) => (
          <li key={step.text} data-done={step.done || undefined}>
            <Bubble mark={step.done ? "filled" : "empty"} />
            <span>
              {step.text}
              {step.done && <span className="visually-hidden"> (feito)</span>}
            </span>
            {!step.done && step.link && (
              <Link className="button button-small" to={step.link.to}>
                {step.link.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
      <p>
        Primeira vez aqui? O <Link to="/guia">Guia</Link> explica o passo a passo e os conceitos
        (construto, item invertido, formato de resposta…).
      </p>
    </section>
  );
}
