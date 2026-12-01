"""The interface every response format implements (Strategy, RF04)."""

from abc import ABC, abstractmethod
from typing import ClassVar

from pydantic import BaseModel, ConfigDict


class ResponseFormat(BaseModel, ABC):
    """How respondents will answer the items; it shapes how the items are written.

    Each format is also the schema of its own parameters (such as the number of points),
    so the API validates them and the batch stores them as `model_dump()`.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    # Name of the prompt file (in app/prompts/<version>/) that describes this format.
    prompt_template: ClassVar[str]

    @abstractmethod
    def prompt_values(self) -> dict[str, str]:
        """Values that fill the placeholders of the format's prompt file."""

    @abstractmethod
    def label(self) -> str:
        """Short description of the format, used in exports and in the batch history."""
