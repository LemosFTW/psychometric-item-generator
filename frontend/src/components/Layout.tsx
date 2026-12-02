import { NavLink, Outlet } from "react-router-dom";

import { Bubble } from "./Bubble";
import styles from "./Layout.module.css";

const SECTIONS = [
  { to: "/escalas", label: "Escalas" },
  { to: "/conectores", label: "Conectores" },
  { to: "/guia", label: "Guia" },
];

/** Page frame: side menu with the sections (Escalas, Conectores, Guia) and the page content. */
export function Layout() {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#conteudo">
        Pular para o conteúdo
      </a>
      <aside className={styles.sidebar}>
        <p className={styles.brand}>
          <span className={styles.brandName}>Gerador de itens</span>
          <span className={styles.brandTagline}>para escalas psicométricas</span>
        </p>
        <nav className={styles.nav} aria-label="Menu principal">
          <ul>
            {SECTIONS.map((section) => (
              <li key={section.to}>
                <NavLink to={section.to} className={styles.navLink}>
                  {({ isActive }) => (
                    <>
                      <Bubble mark={isActive ? "filled" : "empty"} />
                      {section.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main id="conteudo" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
