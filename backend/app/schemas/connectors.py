"""Request and response bodies of the connector routes (RF03, RNF02)."""

from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, SecretStr, StringConstraints

from app.schemas.common import RequiredText, blank_to_none


def _http_url(value: str | None) -> str | None:
    if value is not None and not value.startswith(("http://", "https://")):
        raise ValueError("must start with http:// or https://")
    return value


def _blank_secret_to_none(value: SecretStr | None) -> SecretStr | None:
    if value is None or not value.get_secret_value().strip():
        return None
    return SecretStr(value.get_secret_value().strip())


class ConnectorInput(BaseModel):
    """Data the user fills in to create, edit or test a connector.

    On edit, an empty `api_key` keeps the stored key; `clear_api_key` removes it. The key is
    a SecretStr so it never appears in logs or error messages.
    """

    name: Annotated[RequiredText, Field(max_length=200)]
    provider_type: Annotated[RequiredText, Field(max_length=32)]
    # The limit sits on the text itself: on the outer type it would also run on None (blank).
    base_url: Annotated[
        Annotated[str, StringConstraints(max_length=500)] | None,
        AfterValidator(blank_to_none),
        AfterValidator(_http_url),
    ] = None
    model: Annotated[RequiredText, Field(max_length=200)]
    api_key: Annotated[SecretStr | None, AfterValidator(_blank_secret_to_none)] = None
    clear_api_key: bool = False
    temperature: Annotated[float | None, Field(ge=0, le=2)] = None
    timeout_seconds: Annotated[int, Field(ge=1, le=600)] = 120


class ConnectorRead(BaseModel):
    """A connector as returned by the API: tells whether a key exists, never the key."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    provider_type: str
    base_url: str | None
    model: str
    has_api_key: bool
    temperature: float | None
    timeout_seconds: int
    is_default: bool


class ProviderRead(BaseModel):
    """A provider type the user can choose, with what its form needs."""

    model_config = ConfigDict(from_attributes=True)

    provider_type: str
    display_name: str
    default_base_url: str
    requires_api_key: bool
    supports_temperature: bool


class ConnectionTestResult(BaseModel):
    """Outcome of a connection test; on failure `code` says what went wrong."""

    success: bool
    code: str | None = None
    detail: str | None = None
