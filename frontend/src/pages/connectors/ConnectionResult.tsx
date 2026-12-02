import type { ConnectionTestResult } from "../../api/types";
import { messageForCode } from "../../i18n/errorMessages";
import { useLocale } from "../../i18n/locale";
import { useT } from "../../i18n/messages";

/**
 * Outcome of Testar conexão. On failure it shows the Portuguese explanation of the code
 * and, below it, the provider's own message, which often names the exact problem.
 */
export function ConnectionResult({ result }: { result: ConnectionTestResult }) {
  const t = useT();
  const locale = useLocale();
  if (result.success) {
    return (
      <p role="status" className="notice">
        {t.connectors.works}
      </p>
    );
  }
  return (
    <div role="status" className="notice notice-error">
      <p>{messageForCode(result.code ?? "unexpected_error", locale)}</p>
      {result.detail && <p className="field-hint">{t.connectors.providerAnswer(result.detail)}</p>}
    </div>
  );
}
