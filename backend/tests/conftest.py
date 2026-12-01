"""Fixtures shared by unit and integration tests."""

from collections.abc import Iterator

import pytest
from cryptography.fernet import Fernet
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.database import Database
from app.main import create_app


@pytest.fixture
def secret_key() -> str:
    return Fernet.generate_key().decode()


@pytest.fixture
def settings(secret_key: str) -> Settings:
    return Settings(
        _env_file=None,
        secret_key=SecretStr(secret_key),
        database_url="sqlite:///:memory:",
    )


@pytest.fixture
def database(settings: Settings) -> Database:
    database = Database(settings.database_url)
    database.create_all()
    return database


@pytest.fixture
def app(settings: Settings, database: Database) -> FastAPI:
    return create_app(settings=settings, database=database)


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as client:
        yield client


@pytest.fixture
def session(database: Database) -> Iterator[Session]:
    yield from database.session()
