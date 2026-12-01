import pytest
from cryptography.fernet import Fernet
from sqlalchemy.orm import Session

from app.connectors import ConnectorError
from app.core.crypto import SecretCipher
from app.repositories import ConnectorRepository
from app.schemas.connectors import ConnectorInput
from app.services.connectors import ConnectorService
from app.services.errors import ConflictError, RuleViolationError
from tests.factories import make_connector
from tests.fakes import FakeConnector, FakeConnectorFactory


@pytest.fixture
def cipher(secret_key: str) -> SecretCipher:
    return SecretCipher(secret_key)


@pytest.fixture
def factory() -> FakeConnectorFactory:
    return FakeConnectorFactory()


@pytest.fixture
def service(
    session: Session, cipher: SecretCipher, factory: FakeConnectorFactory
) -> ConnectorService:
    return ConnectorService(ConnectorRepository(session), cipher, factory)


def connector_input(**overrides: object) -> ConnectorInput:
    values: dict[str, object] = {
        "name": "OpenAI",
        "provider_type": "openai_compatible",
        "model": "gpt-4o-mini",
        "api_key": "sk-secret",
    }
    return ConnectorInput.model_validate(values | overrides)


def test_given_api_key_when_creating_connector_then_only_its_encrypted_form_is_stored(
    service: ConnectorService, cipher: SecretCipher
) -> None:
    # Given
    data = connector_input(api_key="sk-secret")

    # When
    connector = service.create_connector(data)

    # Then
    assert connector.encrypted_api_key is not None
    assert "sk-secret" not in connector.encrypted_api_key
    assert cipher.decrypt(connector.encrypted_api_key) == "sk-secret"
    assert connector.has_api_key is True


def test_given_no_connectors_when_creating_two_then_only_the_first_is_default(
    service: ConnectorService,
) -> None:
    # Given: no connector stored

    # When
    first = service.create_connector(connector_input(name="Primeiro"))
    second = service.create_connector(connector_input(name="Segundo"))

    # Then
    assert (first.is_default, second.is_default) == (True, False)


def test_given_name_in_use_when_creating_connector_then_conflict(
    session: Session, service: ConnectorService
) -> None:
    # Given
    make_connector(session, name="OpenAI")

    # When / Then
    with pytest.raises(ConflictError) as raised:
        service.create_connector(connector_input(name="OpenAI"))
    assert raised.value.code == "connector_name_taken"


@pytest.mark.parametrize(
    ("overrides", "expected_code"),
    [
        ({"provider_type": "does_not_exist"}, "connector_unknown_provider"),
        ({"provider_type": "anthropic", "api_key": None}, "connector_api_key_required"),
        ({"provider_type": "anthropic", "temperature": 0.2}, "connector_temperature_unsupported"),
    ],
)
def test_given_data_breaking_provider_rules_when_creating_connector_then_rule_violation(
    service: ConnectorService, overrides: dict[str, object], expected_code: str
) -> None:
    # Given
    data = connector_input(**overrides)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        service.create_connector(data)
    assert raised.value.code == expected_code


def test_given_stored_key_when_updating_without_key_then_stored_key_is_kept(
    service: ConnectorService, cipher: SecretCipher
) -> None:
    # Given
    connector = service.create_connector(connector_input(api_key="sk-secret"))

    # When
    updated = service.update_connector(connector.id, connector_input(model="gpt-5", api_key=""))

    # Then
    assert updated.model == "gpt-5"
    assert updated.encrypted_api_key is not None
    assert cipher.decrypt(updated.encrypted_api_key) == "sk-secret"


def test_given_stored_key_when_updating_with_clear_flag_then_key_is_removed(
    service: ConnectorService,
) -> None:
    # Given
    connector = service.create_connector(connector_input(api_key="sk-secret"))

    # When
    updated = service.update_connector(
        connector.id, connector_input(api_key=None, clear_api_key=True)
    )

    # Then
    assert updated.has_api_key is False


def test_given_two_connectors_when_setting_second_as_default_then_first_is_no_longer_default(
    service: ConnectorService,
) -> None:
    # Given
    first = service.create_connector(connector_input(name="Primeiro"))
    second = service.create_connector(connector_input(name="Segundo"))

    # When
    service.set_default(second.id)

    # Then
    assert [c.name for c in service.list_connectors() if c.is_default] == ["Segundo"]
    assert first.is_default is False


def test_given_working_provider_when_testing_stored_connector_then_success_with_decrypted_key(
    service: ConnectorService, factory: FakeConnectorFactory
) -> None:
    # Given
    connector = service.create_connector(connector_input(api_key="sk-secret", temperature=0.3))

    # When
    result = service.test_connector(connector.id)

    # Then
    assert result.success is True
    provider_type, config = factory.created[-1]
    assert provider_type == "openai_compatible"
    assert (config.model, config.api_key, config.temperature) == ("gpt-4o-mini", "sk-secret", 0.3)


def test_given_failing_provider_when_testing_connector_then_failure_carries_code_and_detail(
    session: Session, cipher: SecretCipher
) -> None:
    # Given
    error = ConnectorError("connector_auth_failed", "The provider rejected the API key.")
    factory = FakeConnectorFactory(FakeConnector(error=error))
    service = ConnectorService(ConnectorRepository(session), cipher, factory)
    connector = service.create_connector(connector_input())

    # When
    result = service.test_connector(connector.id)

    # Then
    assert result.success is False
    assert result.code == "connector_auth_failed"
    assert result.detail == "The provider rejected the API key."


def test_given_key_saved_with_old_secret_key_when_testing_connector_then_key_unreadable(
    session: Session, service: ConnectorService
) -> None:
    # Given: the key was encrypted before SECRET_KEY was replaced
    old_cipher = SecretCipher(Fernet.generate_key().decode())
    connector = make_connector(session, encrypted_api_key=old_cipher.encrypt("sk-secret"))

    # When
    result = service.test_connector(connector.id)

    # Then
    assert result.success is False
    assert result.code == "connector_key_unreadable"


def test_given_draft_data_when_testing_then_nothing_is_stored(
    service: ConnectorService, factory: FakeConnectorFactory
) -> None:
    # Given
    data = connector_input(api_key="sk-draft")

    # When
    result = service.test_draft(data)

    # Then
    assert result.success is True
    assert factory.created[-1][1].api_key == "sk-draft"
    assert service.list_connectors() == []
