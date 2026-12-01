"""FastAPI dependencies shared by the routers.

The application stores its long-lived objects in `app.state`; routers reach them only
through these functions, so tests can swap any of them with `dependency_overrides`.
"""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.crypto import SecretCipher
from app.core.database import Database


def get_settings(request: Request) -> Settings:
    """Return the settings the application was created with."""
    settings: Settings = request.app.state.settings
    return settings


def get_database(request: Request) -> Database:
    """Return the application's single Database instance."""
    database: Database = request.app.state.database
    return database


def get_session(request: Request) -> Iterator[Session]:
    """Open a session for one request and close it when the request ends."""
    yield from get_database(request).session()


def get_cipher(request: Request) -> SecretCipher:
    """Return the cipher used to protect the stored API keys."""
    cipher: SecretCipher = request.app.state.cipher
    return cipher


SessionDep = Annotated[Session, Depends(get_session)]
CipherDep = Annotated[SecretCipher, Depends(get_cipher)]
