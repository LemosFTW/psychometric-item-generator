import type { Connector } from "../api/types";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal"]);
const STORAGE_KEY = "external-send-acknowledged";

/**
 * Whether generating with this connector sends the construct's data out of the user's
 * machine or institution (RNF03). Only an OpenAI-compatible server on a local address is
 * considered local; commercial providers and any other address are external.
 */
export function isExternal(connector: Pick<Connector, "provider_type" | "base_url">): boolean {
  if (connector.provider_type !== "openai_compatible" || !connector.base_url) {
    return true;
  }
  try {
    return !LOCAL_HOSTS.has(new URL(connector.base_url).hostname);
  } catch {
    return true;
  }
}

/** Connectors whose data sending the user already acknowledged, kept in this browser. */
function acknowledged(): Set<number> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "number") : []);
  } catch {
    return new Set();
  }
}

/** Whether the RNF03 warning must still be shown before generating with this connector. */
export function needsSendWarning(connector: Connector): boolean {
  return isExternal(connector) && !acknowledged().has(connector.id);
}

/** Remember that the user read the warning for this connector. */
export function acknowledgeSendWarning(connectorId: number): void {
  const ids = acknowledged();
  ids.add(connectorId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
}
