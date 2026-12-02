import type { ComponentPropsWithoutRef } from "react";

import type { Item } from "../api/types";
import { useT } from "../i18n/messages";
import { Bubble } from "./Bubble";
import { ITEM_MARKS } from "./itemMarks";
import { type ItemToggle, itemToggleId } from "./itemToggle";

/**
 * One item as a line of the questionnaire: code, status bubble and text. The status is
 * also written out for screen readers, since the bubble itself is decorative. With
 * `toggle`, the text is a button that opens the item's actions. Other attributes
 * (data-*, handlers) go to the line itself.
 */
export function ItemLine({
  item,
  toggle,
  children,
  ...rowProps
}: { item: Item; toggle?: ItemToggle } & ComponentPropsWithoutRef<"li">) {
  const t = useT();
  const content = (
    <>
      {item.text}
      <span className="visually-hidden">, {t.common.itemStatus[item.status]}</span>
    </>
  );
  return (
    <li {...rowProps} className="item-row" data-status={item.status} data-open={toggle?.open}>
      <span className="item-code">{item.code}</span>
      <Bubble mark={ITEM_MARKS[item.status]} />
      {toggle ? (
        <button
          type="button"
          id={itemToggleId(item)}
          className="item-text item-toggle"
          aria-expanded={toggle.open}
          aria-controls={toggle.open ? toggle.controls : undefined}
          onClick={toggle.onToggle}
        >
          {content}
        </button>
      ) : (
        <span className="item-text">{content}</span>
      )}
      {children}
    </li>
  );
}
