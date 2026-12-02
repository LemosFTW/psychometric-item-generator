"""Alembic environment: runs migrations against the application's database."""

from logging.config import fileConfig

from alembic import context

import app.models  # noqa: F401  # registers every table in Base.metadata
from app.core.config import load_settings
from app.core.database import Base, Database

config = context.config
if config.config_file_name is not None and config.attributes.get("configure_logger", True):
    fileConfig(config.config_file_name)


def _database_url() -> str:
    # Tests pass the URL directly; otherwise use the same settings as the application.
    url = config.get_main_option("sqlalchemy.url")
    return url or load_settings().database_url


def run_migrations_offline() -> None:
    """Emit the SQL to stdout instead of running it (`alembic upgrade head --sql`)."""
    context.configure(
        url=_database_url(),
        target_metadata=Base.metadata,
        literal_binds=True,
        render_as_batch=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Connect to the database and apply the migrations.

    Steps:
        1. On SQLite, switch foreign keys off for this connection. Batch mode rebuilds a
           table by copying it, dropping the old one and renaming the copy; with foreign
           keys on, dropping the old table would cascade (deleting a batch's items, for
           example). The pragma only takes effect outside a transaction, so it is sent
           on the raw connection before the migration's transaction begins.
        2. Apply the migrations.
        3. On SQLite, check that every foreign key still points to an existing row, so a
           migration that broke the links fails loudly instead of leaving bad data.
    """
    engine = Database(_database_url()).engine
    is_sqlite = engine.dialect.name == "sqlite"
    with engine.connect() as connection:
        # 1.
        if is_sqlite:
            connection.connection.driver_connection.execute("PRAGMA foreign_keys=OFF")  # type: ignore[union-attr]
        # 2.
        context.configure(
            connection=connection,
            target_metadata=Base.metadata,
            # SQLite cannot ALTER most things; batch mode recreates the table instead.
            render_as_batch=True,
        )
        with context.begin_transaction():
            context.run_migrations()
        # 3.
        if is_sqlite:
            broken = connection.exec_driver_sql("PRAGMA foreign_key_check").fetchall()
            if broken:
                raise RuntimeError(f"Migration left broken foreign keys: {broken}")


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
