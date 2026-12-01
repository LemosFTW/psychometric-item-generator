from pathlib import Path

from sqlalchemy import text

from app.core.database import Database


def test_given_sqlite_file_in_missing_folder_when_creating_database_then_folder_is_created(
    tmp_path: Path,
) -> None:
    # Given
    data_dir = tmp_path / "data"
    assert not data_dir.exists()

    # When
    Database(f"sqlite:///{data_dir / 'app.db'}")

    # Then
    assert data_dir.is_dir()


def test_given_sqlite_database_when_opening_a_session_then_foreign_keys_are_enforced() -> None:
    # Given
    database = Database("sqlite:///:memory:")

    # When
    session = next(database.session())
    foreign_keys = session.execute(text("PRAGMA foreign_keys")).scalar_one()

    # Then
    assert foreign_keys == 1
