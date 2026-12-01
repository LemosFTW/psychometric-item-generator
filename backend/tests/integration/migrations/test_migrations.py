from pathlib import Path

from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect

import app.models  # noqa: F401  # registers the tables in Base.metadata
from alembic import command
from app.core.database import Base, Database

BACKEND_DIR = Path(__file__).resolve().parents[3]


def _alembic_config(database_url: str) -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", database_url)
    config.attributes["configure_logger"] = False
    return config


def test_given_empty_database_when_upgrading_to_head_then_schema_matches_the_models(
    tmp_path: Path,
) -> None:
    # Given
    url = f"sqlite:///{tmp_path / 'app.db'}"

    # When
    command.upgrade(_alembic_config(url), "head")

    # Then
    with Database(url).engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), Base.metadata)
    assert differences == []


def test_given_migrated_database_when_downgrading_to_base_then_tables_are_removed(
    tmp_path: Path,
) -> None:
    # Given
    url = f"sqlite:///{tmp_path / 'app.db'}"
    config = _alembic_config(url)
    command.upgrade(config, "head")

    # When
    command.downgrade(config, "base")

    # Then
    remaining = set(inspect(Database(url).engine).get_table_names()) - {"alembic_version"}
    assert remaining == set()
