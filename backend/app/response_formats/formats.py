"""The response formats offered when generating a batch (RF04)."""

from typing import Annotated, Literal

from pydantic import Field

from app.response_formats.base import ResponseFormat
from app.schemas.common import RequiredText

Points = Annotated[int, Field(ge=2, le=11)]


class LikertFormat(ResponseFormat):
    """Agreement with a statement, from "strongly disagree" to "strongly agree"."""

    prompt_template = "format_likert"
    type: Literal["likert"] = "likert"
    points: Points = 5

    def prompt_values(self) -> dict[str, str]:
        return {"points": str(self.points)}

    def label(self) -> str:
        return f"Likert agreement ({self.points} points)"


class FrequencyFormat(ResponseFormat):
    """How often something happens, from "never" to "always"."""

    prompt_template = "format_frequency"
    type: Literal["frequency"] = "frequency"
    points: Points = 5

    def prompt_values(self) -> dict[str, str]:
        return {"points": str(self.points)}

    def label(self) -> str:
        return f"Frequency ({self.points} points)"


class IntensityFormat(ResponseFormat):
    """How strongly something applies, from "not at all" to "extremely"."""

    prompt_template = "format_intensity"
    type: Literal["intensity"] = "intensity"
    points: Points = 5

    def prompt_values(self) -> dict[str, str]:
        return {"points": str(self.points)}

    def label(self) -> str:
        return f"Intensity ({self.points} points)"


class SemanticDifferentialFormat(ResponseFormat):
    """A scale between two opposite adjectives; each item is the pair of poles."""

    prompt_template = "format_semantic_differential"
    type: Literal["semantic_differential"] = "semantic_differential"
    points: Points = 7

    def prompt_values(self) -> dict[str, str]:
        return {"points": str(self.points)}

    def label(self) -> str:
        return f"Semantic differential ({self.points} points)"


class DichotomousFormat(ResponseFormat):
    """Two answers: yes/no or true/false."""

    prompt_template = "format_dichotomous"
    type: Literal["dichotomous"] = "dichotomous"
    options: Literal["yes_no", "true_false"] = "yes_no"

    def prompt_values(self) -> dict[str, str]:
        return {"answers": "Yes or No" if self.options == "yes_no" else "True or False"}

    def label(self) -> str:
        return "Dichotomous (yes/no)" if self.options == "yes_no" else "Dichotomous (true/false)"


class OtherFormat(ResponseFormat):
    """A format the researcher describes in their own words."""

    prompt_template = "format_other"
    type: Literal["other"] = "other"
    description: Annotated[RequiredText, Field(max_length=500)]

    def prompt_values(self) -> dict[str, str]:
        return {"description": self.description}

    def label(self) -> str:
        return f"Other: {self.description}"


class NeutralFormat(ResponseFormat):
    """No format chosen: items are written as neutral statements."""

    prompt_template = "format_none"
    type: Literal["none"] = "none"

    def prompt_values(self) -> dict[str, str]:
        return {}

    def label(self) -> str:
        return "None (neutral statements)"
