"""Item codes: construct acronym + sequential number (RF08)."""

from typing import Protocol

from app.models import Construct


class ItemCodeSource(Protocol):
    """Tells which codes are already used in a scale."""

    def codes_in_scale(self, scale_id: int) -> set[str]: ...


class ItemCodeGenerator:
    """Hands out new codes for a construct; a code is never reused.

    The construct remembers its last number, so deleted items do not free their codes. The
    whole scale is also checked, because a code may already exist there: an item moved from
    another construct keeps its code, and acronyms such as "AE" and "AE1" can produce the
    same text ("AE" + 11 and "AE1" + 1 are both "AE11").
    """

    def __init__(self, items: ItemCodeSource) -> None:
        """Check codes against `items`."""
        self.items = items

    def next_codes(self, construct: Construct, count: int) -> list[str]:
        """Return `count` unused codes and advance the construct's last number.

        Steps:
            1. Collect every code already used in the scale.
            2. Starting after the construct's last number, until `count` codes are found:
                2.1. take the next number and form acronym + number with at least two
                     digits (AE01, ..., AE99, AE100);
                2.2. keep the code only if nobody in the scale uses it.
            3. Store the last number tried in the construct, so these codes are never
               handed out again, even if their items are deleted.
        """
        # 1.
        taken = self.items.codes_in_scale(construct.scale_id)
        # 2.
        codes: list[str] = []
        number = construct.last_item_number
        while len(codes) < count:
            # 2.1.
            number += 1
            code = f"{construct.acronym}{number:02d}"
            # 2.2.
            if code not in taken:
                codes.append(code)
        # 3.
        construct.last_item_number = number
        return codes
