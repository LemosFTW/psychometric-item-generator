import pytest
from cryptography.fernet import Fernet

from app import __main__ as command
from app.core.config import Settings, load_settings


@pytest.fixture(autouse=True)
def isolated_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    # Settings come only from the variables each test sets, never from a real .env file.
    for name in ("SECRET_KEY", "DATABASE_URL", "PORT", "HOST"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(command, "load_settings", lambda: load_settings(env_file=None))


def test_given_valid_settings_when_starting_then_migrates_first_and_serves_on_host_and_port(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Given
    monkeypatch.setenv("SECRET_KEY", Fernet.generate_key().decode())
    monkeypatch.setenv("PORT", "9100")
    monkeypatch.setenv("HOST", "0.0.0.0")
    calls: list[str] = []
    served: list[Settings] = []

    def serve(settings: Settings) -> None:
        calls.append("serve")
        served.append(settings)

    monkeypatch.setattr(command, "migrate", lambda: calls.append("migrate"))
    monkeypatch.setattr(command, "serve", serve)

    # When
    code = command.main()

    # Then
    assert code == 0
    assert calls == ["migrate", "serve"]
    assert (served[0].host, served[0].port) == ("0.0.0.0", 9100)


def test_given_missing_secret_key_when_starting_then_nothing_runs_and_the_reason_is_printed(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # Given: no SECRET_KEY
    calls: list[str] = []
    monkeypatch.setattr(command, "migrate", lambda: calls.append("migrate"))

    # When
    code = command.main()

    # Then
    assert code == 1
    assert calls == []
    assert "SECRET_KEY is missing" in capsys.readouterr().err
