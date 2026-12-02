import { errorMessage } from "../i18n/errorMessages";
import { useLocale } from "../i18n/locale";

/** Shown while data is loading; announced politely to screen readers. */
export function LoadingNotice({ children }: { children: string }) {
  return <p role="status">{children}</p>;
}

/** Shown when a request fails, with the message for its error code in the interface language. */
export function ErrorNotice({ error }: { error: unknown }) {
  const locale = useLocale();
  return (
    <div role="alert" className="notice notice-error">
      {errorMessage(error, locale)}
    </div>
  );
}

/** Shown when a list has nothing yet; says what to do next. */
export function EmptyNotice({ children }: { children: string }) {
  return <p className="notice">{children}</p>;
}
