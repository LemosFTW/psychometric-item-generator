from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect

import app.models  # noqa: F401  # registers the tables in Base.metadata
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


def test_given_batches_with_items_when_upgrading_through_a_table_rebuild_then_items_survive(
    tmp_path: Path,
) -> None:
    # Given: a database before the migration that rebuilds "batches" (drops a column),
    # holding one batch with two items; items cascade on batch deletion
    url = f"sqlite:///{tmp_path / 'app.db'}"
    config = _alembic_config(url)
    command.upgrade(config, "4af76e36ec70")
    with Database(url).engine.begin() as connection:
        connection.exec_driver_sql(
            "INSERT INTO scales (id, name, item_language, created_at)"
            " VALUES (1, 'Escala', 'pt-BR', '2026-12-01')"
        )
        connection.exec_driver_sql(
            "INSERT INTO constructs (id, scale_id, name, acronym, reference_examples,"
            " last_item_number) VALUES (1, 1, 'Autoeficácia', 'AE', '[]', 2)"
        )
        connection.exec_driver_sql(
            "INSERT INTO batches (id, construct_id, model_used, requested_count,"
            " reversed_ratio, response_format, prompt, status, created_at)"
            " VALUES (1, 1, 'llama3', 2, 0, '{\"type\": \"likert\"}', 'p', 'completed',"
            " '2026-12-01')"
        )
        for number in (1, 2):
            connection.exec_driver_sql(
                "INSERT INTO items (batch_id, construct_id, code, original_text, text,"
                " is_reversed, status, updated_at)"
                f" VALUES (1, 1, 'AE0{number}', 'Item', 'Item', 0, 'pending', '2026-12-01')"
            )

    # When
    command.upgrade(config, "head")

    # Then
    with Database(url).engine.connect() as connection:
        items = connection.exec_driver_sql("SELECT code FROM items ORDER BY code").scalars()
        assert list(items) == ["AE01", "AE02"]
