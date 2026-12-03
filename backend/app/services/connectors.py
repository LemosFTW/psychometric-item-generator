"""Use cases of LLM connectors (F1, RF03, RNF02)."""

from collections.abc import Callable, Sequence

from app.connectors import ConnectorConfig, ConnectorError, LLMConnector, ProviderInfo
from app.models import Connector
from app.schemas.connectors import ConnectionTestResult, ConnectorInput
from app.services.errors import ConflictError, NotFoundError, RuleViolationError
from app.services.stores import Cipher, ConnectorFactory, ConnectorStore, SecretDecryptionError


class ConnectorService:
    """Stores connectors with encrypted keys, tests them and builds them for generation."""

    def __init__(
        self, connectors: ConnectorStore, cipher: Cipher, factory: ConnectorFactory
    ) -> None:
        self.connectors = connectors
        self.cipher = cipher
        self.factory = factory

    def list_providers(self) -> Sequence[ProviderInfo]:
        """Return the provider types a connector can use."""
        return self.factory.providers()

    def list_connectors(self) -> Sequence[Connector]:
        """Return every connector."""
        return self.connectors.list_all()

    def get_connector(self, connector_id: int) -> Connector:
        """Return the connector or raise NotFoundError."""
        connector = self.connectors.get(connector_id)
        if connector is None:
            raise NotFoundError("connector_not_found", "Connector not found.")
        return connector

    def get_default_connector(self) -> Connector | None:
        """Return the connector preselected for new batches, if any."""
        return self.connectors.get_default()

    def create_connector(self, data: ConnectorInput) -> Connector:
        """Store a new connector; the first one becomes the default.

        Steps:
            1. Find the provider type in the registry; refuse unknown types.
            2. Refuse a name already used by another connector.
            3. Make it the default if no connector is the default yet.
            4. Apply the data (see `_apply`): encrypt the key, check the provider's rules,
               copy the fields.
            5. Store it.
        """
        # 1.
        provider = self._provider(data.provider_type)
        # 2.
        self._ensure_name_is_free(data.name)
        # 3.
        connector = Connector(is_default=self.connectors.get_default() is None)
        # 4.
        self._apply(connector, data, provider)
        # 5.
        self.connectors.add(connector)
        self.connectors.commit()
        return connector

    def update_connector(self, connector_id: int, data: ConnectorInput) -> Connector:
        """Replace the editable fields; an empty API key keeps the stored one.

        Steps:
            1. Load the connector.
            2. Find the provider type in the registry; refuse unknown types.
            3. If the name changed, refuse a name used by another connector.
            4. Apply the data (see `_apply`).
            5. Save.
        """
        # 1.
        connector = self.get_connector(connector_id)
        # 2.
        provider = self._provider(data.provider_type)
        # 3.
        if data.name != connector.name:
            self._ensure_name_is_free(data.name)
        # 4.
        self._apply(connector, data, provider)
        # 5.
        self.connectors.commit()
        return connector

    def delete_connector(self, connector_id: int) -> None:
        """Delete a connector; its batches stay, with the model name they recorded."""
        self.connectors.delete(self.get_connector(connector_id))
        self.connectors.commit()

    def set_default(self, connector_id: int) -> Connector:
        """Make this connector the one preselected for new batches."""
        connector = self.get_connector(connector_id)
        self.connectors.set_default(connector)
        self.connectors.commit()
        return connector

    def test_connector(self, connector_id: int) -> ConnectionTestResult:
        """Test a stored connector with a short request."""
        connector = self.get_connector(connector_id)
        return _run_test(lambda: self.build_connector(connector))

    def test_draft(self, data: ConnectorInput) -> ConnectionTestResult:
        """Test connector data before it is saved (Tarefa 3: test, then save).

        Steps:
            1. Find the provider type; refuse unknown types.
            2. Check the provider's rules (key required, temperature accepted).
            3. Build a connector from the data as typed, without storing anything.
            4. Make the short test request and report success or the failure's code.
        """
        # 1.
        provider = self._provider(data.provider_type)
        # 2.
        api_key = data.api_key.get_secret_value() if data.api_key else None
        _check_provider_rules(provider, data.temperature, has_api_key=api_key is not None)
        # 3. and 4. (building runs inside the test, so its failures are reported too)
        config = _config(data, api_key)
        return _run_test(lambda: self.factory.create(provider.provider_type, config))

    def build_connector(self, connector: Connector) -> LLMConnector:
        """Build the LLM connector of a stored connector, decrypting its key."""
        config = _config(connector, self._decrypt_key(connector))
        return self.factory.create(connector.provider_type, config)

    def _provider(self, provider_type: str) -> ProviderInfo:
        provider = self.factory.provider(provider_type)
        if provider is None:
            raise RuleViolationError(
                "connector_unknown_provider", f"Unknown provider type: {provider_type}."
            )
        return provider

    def _ensure_name_is_free(self, name: str) -> None:
        if self.connectors.get_by_name(name) is not None:
            raise ConflictError(
                "connector_name_taken", f"Another connector is already named {name}."
            )

    def _apply(self, connector: Connector, data: ConnectorInput, provider: ProviderInfo) -> None:
        """Copy the form data into the connector.

        Steps:
            1. Decide the stored key:
                1.1. `clear_api_key` removes it;
                1.2. a new key replaces it, encrypted (RNF02);
                1.3. no key sent keeps the stored one.
            2. Check the provider's rules against the result (key required, temperature
               accepted).
            3. Copy the other fields.
        """
        # 1.1.
        if data.clear_api_key:
            connector.encrypted_api_key = None
        # 1.2. (for 1.3. nothing needs to be done)
        if data.api_key is not None:
            connector.encrypted_api_key = self.cipher.encrypt(data.api_key.get_secret_value())
        # 2.
        _check_provider_rules(
            provider, data.temperature, has_api_key=connector.encrypted_api_key is not None
        )
        # 3.
        connector.name = data.name
        connector.provider_type = provider.provider_type
        connector.base_url = data.base_url
        connector.model = data.model
        connector.temperature = data.temperature
        connector.timeout_seconds = data.timeout_seconds

    def _decrypt_key(self, connector: Connector) -> str | None:
        if connector.encrypted_api_key is None:
            return None
        try:
            return self.cipher.decrypt(connector.encrypted_api_key)
        except SecretDecryptionError as error:
            raise ConnectorError("connector_key_unreadable", str(error)) from error


def _config(source: Connector | ConnectorInput, api_key: str | None) -> ConnectorConfig:
    # A stored connector and the form data have the same fields; only the key differs
    # (decrypted from storage, or as typed).
    return ConnectorConfig(
        model=source.model,
        base_url=source.base_url,
        api_key=api_key,
        temperature=source.temperature,
        timeout_seconds=source.timeout_seconds,
    )


def _check_provider_rules(
    provider: ProviderInfo, temperature: float | None, *, has_api_key: bool
) -> None:
    if provider.requires_api_key and not has_api_key:
        raise RuleViolationError(
            "connector_api_key_required", f"The {provider.display_name} provider needs an API key."
        )
    if temperature is not None and not provider.supports_temperature:
        raise RuleViolationError(
            "connector_temperature_unsupported",
            f"The {provider.display_name} provider does not accept a temperature; leave it empty.",
        )


def _run_test(build: Callable[[], LLMConnector]) -> ConnectionTestResult:
    # Building may already fail (unreadable key), so it runs inside the same try.
    try:
        build().test_connection()
    except ConnectorError as error:
        return ConnectionTestResult(success=False, code=error.code, detail=error.message)
    return ConnectionTestResult(success=True)
