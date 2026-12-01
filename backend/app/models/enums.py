"""Enumerations stored in the database as plain strings."""

from enum import StrEnum


class ProviderType(StrEnum):
    """LLM provider a connector talks to."""

    OPENAI_COMPATIBLE = "openai_compatible"
    ANTHROPIC = "anthropic"
    GEMINI = "gemini"


class BatchStatus(StrEnum):
    """Lifecycle of a generation batch."""

    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class ItemStatus(StrEnum):
    """Review decision on an item."""

    PENDING = "pending"
    APPROVED = "approved"
    DISCARDED = "discarded"
