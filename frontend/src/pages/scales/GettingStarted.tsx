import { Link } from "react-router-dom";

import { Bubble } from "../../components/Bubble";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

interface GettingStartedProps {
  hasConnector: boolean;
  hasScale: boolean;
}

/**
 * Primeiros passos: what is still missing before the first items can be generated, shown
 * while the program is empty. Each step is a bubble, filled once it is done.
 */
export function GettingStarted({ hasConnector, hasScale }: GettingStartedProps) {
  const g = useT().scales.gettingStarted;
  const steps = [
    {
      done: hasConnector,
      text: g.connector,
      link: { to: paths.newConnector, label: g.newConnector },
    },
    {
      done: hasScale,
      text: g.scale,
      link: { to: paths.newScale, label: g.newScale },
    },
    {
      done: false,
      text: g.generate,
    },
  ];

  return (
    <section className="getting-started" aria-labelledby="getting-started-title">
      <h2 id="getting-started-title" className="page-section-title">
        {g.title}
      </h2>
      <ol>
        {steps.map((step) => (
          <li key={step.text} data-done={step.done || undefined}>
            <Bubble mark={step.done ? "filled" : "empty"} />
            <span>
              {step.text}
              {step.done && <span className="visually-hidden">{g.done}</span>}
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
        {g.guideBefore}
        <Link to={paths.guide}>{g.guideLink}</Link>
        {g.guideAfter}
      </p>
    </section>
  );
}
