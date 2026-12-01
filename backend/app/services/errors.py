"""Errors raised by the services.

Each error carries a stable `code` and an English `message`. The API returns both
(see `app.api.errors`); the web client shows the user a Portuguese text chosen by `code`.
The services themselves know nothing about HTTP.
"""


class ServiceError(Exception):
    """Base class of the errors a service raises on purpose."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class NotFoundError(ServiceError):
    """The requested entity does not exist (or not where it was looked for)."""


class ConflictError(ServiceError):
    """The request clashes with data already stored, such as a repeated acronym."""


class RuleViolationError(ServiceError):
    """The request breaks a business rule, such as generating for a construct without definition."""
