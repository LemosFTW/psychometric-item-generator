from app.generation import ItemCodeGenerator
from app.models import Construct


class UsedCodes:
    """Satisfies ItemCodeSource with a fixed set of codes."""

    def __init__(self, *codes: str) -> None:
        self.codes = set(codes)

    def codes_in_scale(self, scale_id: int) -> set[str]:
        return self.codes


def make_construct(acronym: str = "AE", last_item_number: int = 0) -> Construct:
    return Construct(id=1, scale_id=1, acronym=acronym, last_item_number=last_item_number)


def test_given_new_construct_when_generating_codes_then_acronym_plus_two_digit_sequence() -> None:
    # Given
    construct = make_construct()

    # When
    codes = ItemCodeGenerator(UsedCodes()).next_codes(construct, 3)

    # Then
    assert codes == ["AE01", "AE02", "AE03"]
    assert construct.last_item_number == 3


def test_given_construct_with_previous_items_when_generating_then_numbering_continues() -> None:
    # Given: items up to 12 were generated before, even if some were deleted since
    construct = make_construct(last_item_number=12)

    # When
    codes = ItemCodeGenerator(UsedCodes()).next_codes(construct, 2)

    # Then
    assert codes == ["AE13", "AE14"]


def test_given_codes_already_used_in_scale_when_generating_then_they_are_skipped() -> None:
    # Given: codes taken in the scale, e.g. by items moved in from another construct
    construct = make_construct(last_item_number=0)
    used = UsedCodes("AE02", "AE03")

    # When
    codes = ItemCodeGenerator(used).next_codes(construct, 3)

    # Then
    assert codes == ["AE01", "AE04", "AE05"]
    assert construct.last_item_number == 5


def test_given_more_than_99_items_when_generating_then_codes_keep_growing() -> None:
    # Given
    construct = make_construct(last_item_number=99)

    # When
    codes = ItemCodeGenerator(UsedCodes()).next_codes(construct, 1)

    # Then
    assert codes == ["AE100"]
