"""Abstractions the services depend on, instead of concrete classes.

They are structural (`Protocol`): the repositories, the cipher and the connector registry
satisfy them without inheriting from them, and tests can pass any object with the same
methods.
"""

from collections.abc import Sequence
from typing import Protocol

from app.connectors import ConnectorConfig, LLMConnector, ProviderInfo
from app.core.crypto import SecretDecryptionError
from app.exporters import Exporter
from app.models import Batch, BatchStatus, Connector, Construct, Item, ItemStatus, Scale

__all__ = [
    "BatchStore",
    "Cipher",
    "ConnectorBuilder",
    "ConnectorFactory",
    "ConnectorProvider",
    "ConnectorStore",
    "ConstructProvider",
    "ConstructStore",
    "ExporterProvider",
    "ItemReviewStore",
    "ItemStore",
    "ScaleFinder",
    "ScaleStore",
    "SecretDecryptionError",
]


class ScaleStore(Protocol):
    """Storage of scales."""

    def get(self, entity_id: int) -> Scale | None: ...
    def list_all(self) -> Sequence[Scale]: ...
    def add(self, entity: Scale) -> Scale: ...
    def delete(self, entity: Scale) -> None: ...
    def commit(self) -> None: ...


class ConstructStore(Protocol):
    """Storage of constructs."""

    def get(self, entity_id: int) -> Construct | None: ...
    def list_by_scale(self, scale_id: int) -> Sequence[Construct]: ...
    def get_by_acronym(self, scale_id: int, acronym: str) -> Construct | None: ...
    def add(self, entity: Construct) -> Construct: ...
    def delete(self, entity: Construct) -> None: ...
    def commit(self) -> None: ...


class ScaleFinder(Protocol):
    """Finds a scale or raises NotFoundError; used by services that work inside a scale."""

    def get_scale(self, scale_id: int) -> Scale: ...


class ConnectorStore(Protocol):
    """Storage of connectors; at most one of them is the default."""

    def get(self, entity_id: int) -> Connector | None: ...
    def list_all(self) -> Sequence[Connector]: ...
    def get_by_name(self, name: str) -> Connector | None: ...
    def get_default(self) -> Connector | None: ...
    def set_default(self, connector: Connector) -> None: ...
    def add(self, entity: Connector) -> Connector: ...
    def delete(self, entity: Connector) -> None: ...
    def commit(self) -> None: ...


class Cipher(Protocol):
    """Encrypts the API keys before they are stored (RNF02).

    `decrypt` raises SecretDecryptionError when the text cannot be read (e.g. the secret
    key changed); the error is part of this contract, so services catch it from here.
    """

    def encrypt(self, plaintext: str) -> str: ...
    def decrypt(self, ciphertext: str) -> str: ...


class ConnectorFactory(Protocol):
    """Knows the provider types and builds a connector for one of them."""

    def providers(self) -> Sequence[ProviderInfo]: ...
    def provider(self, provider_type: str) -> ProviderInfo | None: ...
    def create(self, provider_type: str, config: ConnectorConfig) -> LLMConnector: ...


class BatchStore(Protocol):
    """Storage of generation batches."""

    def get(self, entity_id: int) -> Batch | None: ...
    def list_by_construct(self, construct_id: int) -> Sequence[Batch]: ...
    def list_by_status(self, status: BatchStatus) -> Sequence[Batch]: ...
    def add(self, entity: Batch) -> Batch: ...
    def commit(self) -> None: ...


class ItemStore(Protocol):
    """Storage of items, including the codes already used in a scale."""

    def add(self, entity: Item) -> Item: ...
    def codes_in_scale(self, scale_id: int) -> set[str]: ...


class ItemReviewStore(Protocol):
    """Items as the review screen reads and changes them."""

    def get(self, entity_id: int) -> Item | None: ...
    def list_by_scale(
        self,
        scale_id: int,
        status: ItemStatus | None = None,
        *,
        construct_id: int | None = None,
        batch_id: int | None = None,
    ) -> Sequence[Item]: ...
    def commit(self) -> None: ...


class ConstructProvider(Protocol):
    """Finds constructs inside a scale; implemented by ConstructService."""

    def get_construct(self, scale_id: int, construct_id: int) -> Construct: ...
    def get_construct_for_generation(self, scale_id: int, construct_id: int) -> Construct: ...


class ConnectorProvider(Protocol):
    """Finds the connector a new batch will use; implemented by ConnectorService."""

    def get_connector(self, connector_id: int) -> Connector: ...
    def get_default_connector(self) -> Connector | None: ...


class ConnectorBuilder(Protocol):
    """Builds a stored connector, key decrypted, for a call; implemented by ConnectorService."""

    def build_connector(self, connector: Connector) -> LLMConnector: ...


class ExporterProvider(Protocol):
    """Finds the exporter of a file format; implemented by ExporterRegistry."""

    def get(self, format_name: str) -> Exporter | None: ...
