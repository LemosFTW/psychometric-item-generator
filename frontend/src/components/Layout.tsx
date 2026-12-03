import { Link, NavLink, Outlet } from "react-router-dom";

import { Bubble } from "./Bubble";
import styles from "./Layout.module.css";
import { htmlLang, LOCALES, type Locale, setLocale, useLocale } from "../i18n/locale";
import { type Messages, useT } from "../i18n/messages";
import { paths } from "../app/paths";

/** The menu's sections; labels come from the messages. */
const SECTIONS: { to: string; key: keyof Messages["common"]["nav"]; end?: boolean }[] = [
  { to: paths.home, key: "home", end: true },
  { to: paths.scales, key: "scales" },
  { to: paths.connectors, key: "connectors" },
  { to: paths.guide, key: "guide" },
];

/** Each interface language, named in itself so anyone can find their own. */
const LANGUAGE_NAMES: Record<Locale, string> = { pt: "Português", en: "English" };

/**
 * Page frame: side menu with the sections (Início, Escalas, Conectores, Guia), the
 * interface language switch, and the page content.
 */
export function Layout() {
  const t = useT();
  const locale = useLocale();
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#conteudo">
        {t.common.skipToContent}
      </a>
      <aside className={styles.sidebar}>
        <Link to={paths.home} className={styles.brand}>
          <span className={styles.brandName}>{t.common.appName}</span>
          <span className={styles.brandTagline}>{t.common.appTagline}</span>
        </Link>
        <nav className={styles.nav} aria-label={t.common.mainMenu}>
          <ul>
            {SECTIONS.map((section) => (
              <li key={section.to}>
                <NavLink to={section.to} end={section.end} className={styles.navLink}>
                  {({ isActive }) => (
                    <>
                      <Bubble mark={isActive ? "filled" : "empty"} />
                      {t.common.nav[section.key]}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.languages} role="group" aria-label={t.common.languageSwitch}>
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              lang={htmlLang(option)}
              className={styles.language}
              aria-pressed={locale === option}
              onClick={() => setLocale(option)}
            >
              {LANGUAGE_NAMES[option]}
            </button>
          ))}
        </div>
      </aside>
      <main id="conteudo" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
