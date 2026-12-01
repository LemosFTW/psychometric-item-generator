import { NavLink } from "react-router-dom";

interface Tab {
  to: string;
  label: string;
  /** Match the address exactly (for the tab at the page's own address). */
  end?: boolean;
}

/** Tabs of a page, as links with their own address, so each tab can be bookmarked. */
export function TabNav({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.end} className="tab">
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
