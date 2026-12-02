import type { Crumb } from "../components/Breadcrumbs";
import { useConstruct } from "./useConstructs";
import { useScale } from "./useScales";

/**
 * The path to a scale, or to a construct of it, for the breadcrumbs. Names come from the
 * cached scale and construct; while they load, a generic label stands in.
 */
export function useTrail(scaleId: number, constructId?: number): Crumb[] {
  const scale = useScale(scaleId);
  const construct = useConstruct(scaleId, constructId ?? 0, constructId !== undefined);
  const crumbs: Crumb[] = [
    { to: "/escalas", label: "Escalas" },
    { to: `/escalas/${scaleId}`, label: scale.data?.name ?? "Escala" },
  ];
  if (constructId !== undefined) {
    crumbs.push({
      to: `/escalas/${scaleId}/construtos/${constructId}`,
      label: construct.data ? `${construct.data.acronym} – ${construct.data.name}` : "Construto",
    });
  }
  return crumbs;
}
