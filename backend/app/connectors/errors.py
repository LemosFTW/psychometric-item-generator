"""Errors raised by the connectors when a provider cannot produce a usable answer."""


class ConnectorError(Exception):
    """A provider call failed. `code` is stable so the client can explain it to the user."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
