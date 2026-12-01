"""Connector: how to reach one LLM (provider, address, model and credentials)."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import string_enum
from app.models.enums import ProviderType


class Connector(Base):
    """A configured LLM connector (RF03). The API key is stored encrypted (RNF02)."""

    __tablename__ = "connectors"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    provider_type: Mapped[ProviderType] = mapped_column(string_enum(ProviderType))
    base_url: Mapped[str | None] = mapped_column(String(500))
    model: Mapped[str] = mapped_column(String(200))
    encrypted_api_key: Mapped[str | None] = mapped_column(String(1000))
    temperature: Mapped[float | None]
    timeout_seconds: Mapped[int] = mapped_column(default=120)
    is_default: Mapped[bool] = mapped_column(default=False)
