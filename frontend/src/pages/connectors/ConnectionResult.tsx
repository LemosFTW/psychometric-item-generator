import type { ConnectionTestResult } from "../../api/types";
import { messageForCode } from "../../i18n/errorMessages";

/**
 * Outcome of Testar conexão. On failure it shows the Portuguese explanation of the code
 * and, below it, the provider's own message, which often names the exact problem.
 */
export function ConnectionResult({ result }: { result: ConnectionTestResult }) {
  if (result.success) {
    return (
      <p role="status" className="notice">
        Conexão funcionando: o modelo respondeu.
      </p>
    );
  }
  return (
    <div role="status" className="notice notice-error">
      <p>{messageForCode(result.code ?? "unexpected_error")}</p>
      {result.detail && <p className="field-hint">Resposta do provedor: {result.detail}</p>}
    </div>
  );
}
