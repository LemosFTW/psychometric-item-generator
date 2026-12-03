"""FastAPI dependencies shared by the routers.

The application stores its long-lived objects in `app.state`; routers reach them only
through these functions, so tests can swap any of them with `dependency_overrides`.
"""

from collections.abc import Iterator
from contextlib import AbstractContextManager
from typing import Annotated, Any

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.connectors import ConnectorRegistry
from app.core.config import Settings
from app.core.crypto import SecretCipher
from app.core.database import Database
from app.exporters import ExporterRegistry
from app.generation import ItemCodeGenerator, PromptBuilder, ResponseValidator
from app.repositories import (
    BatchRepository,
    ConnectorRepository,
    ConstructRepository,
    ItemRepository,
    ScaleRepository,
)
from app.services.batch_runner import BatchRunner
from app.services.batches import BatchService
from app.services.connectors import ConnectorService
from app.services.constructs import ConstructService
from app.services.exports import ExportService
from app.services.items import ItemService
from app.services.scales import ScaleService


def get_settings(request: Request) -> Settings:
    """Return the settings the application was created with."""
    settings: Settings = request.app.state.settings
    return settings


def get_database(request: Request) -> Database:
    """Return the application's single Database instance."""
    database: Database = request.app.state.database
    return database


def get_session(request: Request) -> Iterator[Session]:
    """Open a session for one request and close it when the request ends."""
    yield from get_database(request).session()


def get_cipher(request: Request) -> SecretCipher:
    """Return the cipher used to protect the stored API keys."""
    cipher: SecretCipher = request.app.state.cipher
    return cipher


def get_connector_registry(request: Request) -> ConnectorRegistry:
    """Return the registry that builds the LLM connectors."""
    registry: ConnectorRegistry = request.app.state.connector_registry
    return registry


SessionDep = Annotated[Session, Depends(get_session)]
CipherDep = Annotated[SecretCipher, Depends(get_cipher)]
ConnectorRegistryDep = Annotated[ConnectorRegistry, Depends(get_connector_registry)]


def get_scale_service(session: SessionDep) -> ScaleService:
    """Build the scale service on the request's session."""
    return ScaleService(ScaleRepository(session))


ScaleServiceDep = Annotated[ScaleService, Depends(get_scale_service)]


def get_construct_service(session: SessionDep, scale_service: ScaleServiceDep) -> ConstructService:
    """Build the construct service on the request's session."""
    return ConstructService(ConstructRepository(session), scale_service)


ConstructServiceDep = Annotated[ConstructService, Depends(get_construct_service)]


def get_connector_service(
    session: SessionDep, cipher: CipherDep, registry: ConnectorRegistryDep
) -> ConnectorService:
    """Build the connector service on the request's session."""
    return ConnectorService(ConnectorRepository(session), cipher, registry)


ConnectorServiceDep = Annotated[ConnectorService, Depends(get_connector_service)]


def build_batch_service(
    session: Session, cipher: SecretCipher, registry: ConnectorRegistry
) -> BatchService:
    """Assemble the service that starts batches and reads them back."""
    return BatchService(
        batches=BatchRepository(session),
        constructs=ConstructService(
            ConstructRepository(session), ScaleService(ScaleRepository(session))
        ),
        connectors=ConnectorService(ConnectorRepository(session), cipher, registry),
        prompt_builder=PromptBuilder(),
    )


def build_batch_runner(
    session: Session,
    cipher: SecretCipher,
    registry: ConnectorRegistry,
    save_lock: AbstractContextManager[Any] | None = None,
) -> BatchRunner:
    """Assemble the runner the background jobs use to finish batches."""
    items = ItemRepository(session)
    return BatchRunner(
        batches=BatchRepository(session),
        items=items,
        connectors=ConnectorService(ConnectorRepository(session), cipher, registry),
        validator=ResponseValidator(),
        code_generator=ItemCodeGenerator(items),
        save_lock=save_lock,
    )


def get_batch_service(
    session: SessionDep, cipher: CipherDep, registry: ConnectorRegistryDep
) -> BatchService:
    """Build the batch service on the request's session (starting and reading batches)."""
    return build_batch_service(session, cipher, registry)


BatchServiceDep = Annotated[BatchService, Depends(get_batch_service)]


def get_item_service(
    session: SessionDep, scale_service: ScaleServiceDep, construct_service: ConstructServiceDep
) -> ItemService:
    """Build the item review service on the request's session."""
    return ItemService(ItemRepository(session), scale_service, construct_service)


ItemServiceDep = Annotated[ItemService, Depends(get_item_service)]


def get_export_service(session: SessionDep, scale_service: ScaleServiceDep) -> ExportService:
    """Build the export service on the request's session."""
    return ExportService(ItemRepository(session), scale_service, ExporterRegistry())


ExportServiceDep = Annotated[ExportService, Depends(get_export_service)]
