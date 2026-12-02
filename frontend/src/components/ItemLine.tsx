import type { ComponentPropsWithoutRef } from "react";

import type { Item } from "../api/types";
import { ITEM_STATUS_LABELS } from "../i18n/labels";
import { Bubble } from "./Bubble";
import { ITEM_MARKS } from "./itemMarks";

/**
 * One item as a line of the questionnaire: code, status bubble and text. The status is
 * also written out for screen readers, since the bubble itself is decorative. Other
 * attributes (data-*, handlers) go to the line itself.
 */
export function ItemLine({
  item,
  children,
  ...rowProps
}: { item: Item } & ComponentPropsWithoutRef<"li">) {
  return (
    <li {...rowProps} className="item-row" data-status={item.status}>
      <span className="item-code">{item.code}</span>
      <Bubble mark={ITEM_MARKS[item.status]} />
      <span className="item-text">
        {item.text}
        <span className="visually-hidden">, {ITEM_STATUS_LABELS[item.status]}</span>
      </span>
      {children}
    </li>
  );
}
