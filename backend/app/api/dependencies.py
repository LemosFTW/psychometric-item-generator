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
    settings: Settings = request.app.state.settings
    return settings


def get_database(request: Request) -> Database:
    database: Database = request.app.state.database
    return database


def get_session(request: Request) -> Iterator[Session]:
    yield from get_database(request).session()


def get_cipher(request: Request) -> SecretCipher:
    cipher: SecretCipher = request.app.state.cipher
    return cipher


SessionDep = Annotated[Session, Depends(get_session)]
CipherDep = Annotated[SecretCipher, Depends(get_cipher)]
