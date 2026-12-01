from pathlib import Path

import pytest
from cryptography.fernet import Fernet

from app.core.config import ConfigurationError, load_settings


@pytest.fixture(autouse=True)
def clean_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    # Keep the developer's real environment out of these tests.
    for name in ("SECRET_KEY", "DATABASE_URL", "PORT"):
        monkeypatch.delenv(name, raising=False)


def test_given_no_secret_key_when_loading_settings_then_error_names_the_missing_variable() -> None:
    # Given: an environment without SECRET_KEY (see fixture)

    # When / Then
    with pytest.raises(ConfigurationError, match="SECRET_KEY is missing"):
        load_settings(env_file=None)


def test_given_empty_secret_key_line_when_loading_settings_then_it_is_reported_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Given: the line "SECRET_KEY=" from .env.example, left unfilled
    monkeypatch.setenv("SECRET_KEY", "")

    # When / Then
    with pytest.raises(ConfigurationError) as raised:
        load_settings(env_file=None)
    assert str(raised.value) == (
        "Invalid configuration: SECRET_KEY is missing (set it in the .env file)"
    )


def test_given_malformed_secret_key_when_loading_settings_then_error_explains_the_format(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Given
    monkeypatch.setenv("SECRET_KEY", "not-a-fernet-key")

    # When / Then
    with pytest.raises(ConfigurationError, match="Fernet key"):
        load_settings(env_file=None)


def test_given_only_secret_key_when_loading_settings_then_defaults_point_to_sqlite_in_data_dir(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Given
    monkeypatch.setenv("SECRET_KEY", Fernet.generate_key().decode())

    # When
    settings = load_settings(env_file=None)

    # Then
    assert settings.database_url.startswith("sqlite:///")
    assert settings.database_url.endswith("/data/app.db")
    assert settings.port == 8000


def test_given_env_file_with_values_when_loading_settings_then_values_are_read_from_it(
    tmp_path: Path,
) -> None:
    # Given
    env_file = tmp_path / ".env"
    env_file.write_text(f"SECRET_KEY={Fernet.generate_key().decode()}\nPORT=9000\n")

    # When
    settings = load_settings(env_file=env_file)

    # Then
    assert settings.port == 9000
