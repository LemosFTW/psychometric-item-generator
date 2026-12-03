import type { Crumb } from "../components/Breadcrumbs";
import { useConstruct } from "./useConstructs";
import { useScale } from "./useScales";
import { useT } from "../i18n/messages";
import { paths } from "../app/paths";

/**
 * The path to a scale, or to a construct of it, for the breadcrumbs. Names come from the
 * cached scale and construct; while they load, a generic label stands in.
 */
export function useTrail(scaleId: number, constructId?: number): Crumb[] {
  const t = useT();
  const scale = useScale(scaleId);
  const construct = useConstruct(scaleId, constructId ?? 0, constructId !== undefined);
  const crumbs: Crumb[] = [
    { to: paths.scales, label: t.common.nav.scales },
    { to: paths.scale(scaleId), label: scale.data?.name ?? t.common.scaleFallback },
  ];
  if (constructId !== undefined) {
    crumbs.push({
      to: paths.construct(scaleId, constructId),
      label: construct.data
        ? `${construct.data.acronym} – ${construct.data.name}`
        : t.common.constructFallback,
    });
  }
  return crumbs;
}
