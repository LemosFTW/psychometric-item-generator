"""Database engine, session factory and declarative base for the ORM models."""

from collections.abc import Iterator
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, MetaData, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

# Explicit constraint names keep Alembic migrations stable, also on SQLite batch mode.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Base class of every ORM model."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Database:
    """Owns the engine and hands out sessions; one instance per application."""

    def __init__(self, url: str) -> None:
        """Connect to `url`; for a SQLite file, create its folder if it does not exist."""
        self.engine = _create_engine(url)
        self._session_factory = sessionmaker(bind=self.engine, expire_on_commit=False)

    def session(self) -> Iterator[Session]:
        """Yield a session and close it afterwards (used as a FastAPI dependency)."""
        with self._session_factory() as session:
            yield session

    def create_all(self) -> None:
        """Create every table directly. Meant for tests; real databases use Alembic."""
        import app.models  # noqa: F401  # registers the tables; imported late to avoid a cycle

        Base.metadata.create_all(self.engine)


def _create_engine(url: str) -> Engine:
    """Create the engine, adjusting SQLite to how the application uses it.

    Steps:
        1. Any database other than SQLite (PostgreSQL) is used as configured.
        2. SQLite:
            2.1. in memory (tests): one shared connection, otherwise each session would
                 see an empty database;
            2.2. file: create its folder (data/) if missing;
            2.3. both: allow use from several threads (background generations) and turn
                 on foreign keys, which SQLite ignores by default.
    """
    # 1.
    parsed = make_url(url)
    if parsed.get_backend_name() != "sqlite":
        return create_engine(url)

    # 2.
    in_memory = parsed.database in (None, "", ":memory:")
    if in_memory:
        # 2.1.
        engine = create_engine(url, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    else:
        # 2.2.
        Path(str(parsed.database)).parent.mkdir(parents=True, exist_ok=True)
        engine = create_engine(url, connect_args={"check_same_thread": False})

    # 2.3.
    event.listen(engine, "connect", _enable_sqlite_foreign_keys)
    return engine


def _enable_sqlite_foreign_keys(dbapi_connection: Any, _record: Any) -> None:
    # SQLite ignores foreign keys unless this pragma is set on every connection.
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()
