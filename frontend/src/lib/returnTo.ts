import { useLocation } from "react-router-dom";

/** Where a page was opened from, so it can offer a way back (sent as router state). */
export interface ReturnTo {
  path: string;
  label: string;
}

/** Router state that carries a ReturnTo: `<Link to=... state={returnState(...)}>`. */
export function returnState(path: string, label: string): { returnTo: ReturnTo } {
  return { returnTo: { path, label } };
}

/**
 * The page this one was opened from, if the link that opened it said so. Router state is
 * plain data from history, so its shape is checked before use.
 */
export function useReturnTo(): ReturnTo | null {
  const state: unknown = useLocation().state;
  if (typeof state !== "object" || state === null || !("returnTo" in state)) {
    return null;
  }
  const { returnTo } = state;
  if (
    typeof returnTo === "object" &&
    returnTo !== null &&
    "path" in returnTo &&
    "label" in returnTo &&
    typeof returnTo.path === "string" &&
    typeof returnTo.label === "string"
  ) {
    return { path: returnTo.path, label: returnTo.label };
  }
  return null;
}
