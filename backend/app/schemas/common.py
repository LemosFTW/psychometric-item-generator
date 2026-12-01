"""Field types shared by the API schemas."""

from typing import Annotated

from pydantic import AfterValidator, StringConstraints

# Required text: surrounding spaces are removed and an empty value is rejected.
RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


def blank_to_none(value: str | None) -> str | None:
    """Turn a text left blank in a form into None."""
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


# Optional text: a field left blank in a form is stored as "not informed" (None).
OptionalText = Annotated[str | None, AfterValidator(blank_to_none)]
