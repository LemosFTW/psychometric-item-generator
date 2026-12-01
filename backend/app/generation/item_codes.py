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
        """Return `count` unused codes and advance the construct's last number."""
        taken = self.items.codes_in_scale(construct.scale_id)
        codes: list[str] = []
        number = construct.last_item_number
        while len(codes) < count:
            number += 1
            code = f"{construct.acronym}{number:02d}"
            if code not in taken:
                codes.append(code)
        construct.last_item_number = number
        return codes
