import { Link } from "react-router-dom";

import { Bubble } from "../../components/Bubble";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** Início: what the program is for, how it works and what it does not do. */
export function HomePage() {
  const h = useT().guide.home;
  return (
    <section className="page home" aria-labelledby="home-title">
      <div className="home-hero">
        <div className="home-intro">
          <h1 id="home-title" className="home-title">
            {h.title}
          </h1>
          <p className="home-lead">{h.lead}</p>
          <div className="actions">
            <Link className="button button-primary" to={paths.scales}>
              {h.start}
            </Link>
            <Link className="button" to={paths.guide}>
              {h.readGuide}
            </Link>
          </div>
        </div>

        <figure className="home-sheet">
          <div className="home-sheet-head">
            <span className="home-sheet-construct">{h.sampleConstruct}</span>
            <span className="home-sheet-definition">{h.sampleDefinition}</span>
          </div>
          <ol className="home-sheet-items">
            {h.sampleItems.map((item) => (
              <li key={item.code} data-status={item.mark}>
                <span className="item-code">{item.code}</span>
                <Bubble mark={item.mark} />
                <span className="home-sheet-text">
                  {item.text}
                  <span className="visually-hidden">, {item.status}</span>
                  {item.tag && <span className="home-sheet-tag">{item.tag}</span>}
                </span>
              </li>
            ))}
          </ol>
          <figcaption>{h.sampleCaption}</figcaption>
        </figure>
      </div>

      <section className="page-section" aria-labelledby="stages-title">
        <h2 id="stages-title" className="page-section-title">
          {h.howItWorks}
        </h2>
        <ol className="home-stages">
          {h.stages.map((stage) => (
            <li key={stage.title}>
              <h3 className="home-stage-title">{stage.title}</h3>
              <p>{stage.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="home-columns">
        <section className="page-section" aria-labelledby="audience-title">
          <h2 id="audience-title" className="page-section-title">
            {h.audienceTitle}
          </h2>
          <p>
            {h.audienceBefore}
            <Link to={paths.guide}>{h.audienceLink}</Link>
            {h.audienceAfter}
          </p>
        </section>

        <section className="page-section" aria-labelledby="limits-title">
          <h2 id="limits-title" className="page-section-title">
            {h.limitsTitle}
          </h2>
          <ul className="home-limits">
            {h.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
