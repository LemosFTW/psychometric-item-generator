"""Application settings, read from environment variables or the `.env` file."""

from pathlib import Path

from cryptography.fernet import Fernet
from pydantic import Field, SecretStr, ValidationError, field_validator
from pydantic_core import ErrorDetails
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_DATA_DIR = PROJECT_ROOT / "data"
DEFAULT_ENV_FILE = PROJECT_ROOT / ".env"
DEFAULT_FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


_MISSING_SECRET_KEY = "SECRET_KEY is missing (set it in the .env file)"


class ConfigurationError(RuntimeError):
    """Raised when the application cannot start because of missing or invalid settings."""


class Settings(BaseSettings):
    """Settings shared by the whole backend."""

    model_config = SettingsConfigDict(env_file_encoding="utf-8", extra="ignore")

    secret_key: SecretStr = Field(
        description="Fernet key used to encrypt the API keys stored in the database.",
    )
    database_url: str = Field(
        default=f"sqlite:///{DEFAULT_DATA_DIR / 'app.db'}",
        description="SQLAlchemy connection URL. SQLite by default; PostgreSQL also works.",
    )
    port: int = Field(default=8000, ge=1, le=65535)
    host: str = Field(
        default="127.0.0.1",
        description="Address the server listens on; 0.0.0.0 to accept other computers.",
    )
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])
    frontend_dist: Path | None = Field(
        default=DEFAULT_FRONTEND_DIST,
        description="Built web client served at /, when the folder exists (manual install).",
    )

    @field_validator("secret_key")
    @classmethod
    def _validate_fernet_key(cls, value: SecretStr) -> SecretStr:
        # .env.example ships the line "SECRET_KEY=" empty: an empty value means "not set".
        if not value.get_secret_value().strip():
            raise ValueError(_MISSING_SECRET_KEY)
        try:
            Fernet(value.get_secret_value().encode())
        except ValueError as error:
            raise ValueError(
                "SECRET_KEY must be a Fernet key (32 url-safe base64-encoded bytes). "
                "Generate one with the command shown in the README."
            ) from error
        return value


def load_settings(env_file: Path | None = DEFAULT_ENV_FILE) -> Settings:
    """Load the settings, turning validation problems into a readable startup error.

    Environment variables take precedence over the values in `env_file`.
    """
    try:
        return Settings(_env_file=env_file)
    except ValidationError as error:
        problems = "; ".join(_describe(detail) for detail in error.errors())
        raise ConfigurationError(f"Invalid configuration: {problems}") from error


def _describe(detail: ErrorDetails) -> str:
    field = ".".join(str(part) for part in detail["loc"]).upper()
    if detail["type"] == "missing":
        return f"{field} is missing (set it in the .env file)"
    # Messages of our own validators already name the field; pydantic prefixes them.
    message = detail["msg"].removeprefix("Value error, ")
    return message if message.startswith(field) else f"{field}: {message}"
