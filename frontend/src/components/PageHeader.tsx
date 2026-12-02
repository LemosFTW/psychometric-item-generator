import type { ReactNode } from "react";

import type { TermId } from "../i18n/glossary";
import { Term } from "./Term";

interface PageHeaderProps {
  title: string;
  titleId: string;
  lead?: ReactNode;
  actions?: ReactNode;
  /** A short line above the title placing the page, e.g. the scale a construct belongs to. */
  context?: ReactNode;
  /** A glossary concept the page is about; adds its "?" next to the title. */
  term?: TermId;
}

/** Title of a page, with its context, a lead paragraph and the page's main actions. */
export function PageHeader({ title, titleId, lead, actions, context, term }: PageHeaderProps) {
  return (
    <header className="page-header">
      {context && <p className="page-context">{context}</p>}
      <div className="page-title-row">
        <div className="page-title-term">
          <h1 id={titleId} className="page-title">
            {title}
          </h1>
          {term && <Term id={term} />}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
      {lead && <div className="page-lead">{lead}</div>}
    </header>
  );
}
