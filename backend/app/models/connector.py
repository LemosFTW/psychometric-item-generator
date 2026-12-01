"""Connector: how to reach one LLM (provider, address, model and credentials)."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Connector(Base):
    """A configured LLM connector (RF03). The API key is stored encrypted (RNF02)."""

    __tablename__ = "connectors"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    # Key of a connector class in the registry (app.connectors.registry). Plain text, so a
    # new provider needs no migration (RNF01); the service rejects unknown types.
    provider_type: Mapped[str] = mapped_column(String(32))
    base_url: Mapped[str | None] = mapped_column(String(500))
    model: Mapped[str] = mapped_column(String(200))
    encrypted_api_key: Mapped[str | None] = mapped_column(String(1000))
    temperature: Mapped[float | None]
    timeout_seconds: Mapped[int] = mapped_column(default=120)
    is_default: Mapped[bool] = mapped_column(default=False)

    @property
    def has_api_key(self) -> bool:
        """Whether a key is stored; the key itself never leaves the server (RNF02)."""
        return self.encrypted_api_key is not None
