import { useParams } from "react-router-dom";

/** A numeric id from the address, such as `:scaleId`; NaN when it is not a number. */
export function useNumberParam(name: string): number {
  const value = useParams()[name];
  return value === undefined ? Number.NaN : Number(value);
}
