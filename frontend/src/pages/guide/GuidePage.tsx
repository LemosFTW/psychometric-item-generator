import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { GLOSSARY, TERM_IDS } from "../../i18n/glossary";
import { useLocale } from "../../i18n/locale";
import { useT } from "../../i18n/messages";

/** Guia: how the program is used, step by step, and what each concept means. */
export function GuidePage() {
  const { hash } = useLocation();
  const g = useT().guide.guide;
  const glossary = GLOSSARY[useLocale()];

  // A link such as /guia#invertido opens the page at that concept.
  useEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    }
  }, [hash]);

  return (
    <section className="page guide" aria-labelledby="guide-title">
      <PageHeader title={g.title} titleId="guide-title" lead={g.lead} />

      <section className="page-section" aria-labelledby="steps-title">
        <h2 id="steps-title" className="page-section-title">
          {g.stepsTitle}
        </h2>
        <ol className="guide-steps">
          {g.steps.map((step) => (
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
        <p className="notice">{g.disclaimer}</p>
      </section>

      <section className="page-section" aria-labelledby="glossary-title">
        <h2 id="glossary-title" className="page-section-title">
          {g.glossaryTitle}
        </h2>
        <dl className="glossary">
          {TERM_IDS.map((id) => {
            const entry = glossary[id];
            return (
              <div key={id} id={id} className="glossary-entry" tabIndex={-1}>
                <dt>{entry.term}</dt>
                <dd>
                  <p>{entry.definition}</p>
                  {entry.example && <p className="term-example">{entry.example}</p>}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>
    </section>
  );
}
