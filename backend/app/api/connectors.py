"""Routes of LLM connectors (F1, RF03). No response ever carries an API key (RNF02)."""

from fastapi import APIRouter, status

from app.api.dependencies import ConnectorServiceDep
from app.models import Connector
from app.schemas.connectors import (
    ConnectionTestResult,
    ConnectorInput,
    ConnectorRead,
    ProviderRead,
)

router = APIRouter(prefix="/connectors", tags=["connectors"])


@router.get("/providers")
def list_providers(service: ConnectorServiceDep) -> list[ProviderRead]:
    """List the provider types and what each one needs in the form."""
    return [ProviderRead.model_validate(provider) for provider in service.list_providers()]


@router.post("/test")
def test_draft_connector(
    data: ConnectorInput, service: ConnectorServiceDep
) -> ConnectionTestResult:
    """Test connector data before saving it."""
    return service.test_draft(data)


@router.get("")
def list_connectors(service: ConnectorServiceDep) -> list[ConnectorRead]:
    """List every connector."""
    return [_to_read(connector) for connector in service.list_connectors()]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_connector(data: ConnectorInput, service: ConnectorServiceDep) -> ConnectorRead:
    """Create a connector; its API key is stored encrypted."""
    return _to_read(service.create_connector(data))


@router.get("/{connector_id}")
def get_connector(connector_id: int, service: ConnectorServiceDep) -> ConnectorRead:
    """Return one connector."""
    return _to_read(service.get_connector(connector_id))


@router.put("/{connector_id}")
def update_connector(
    connector_id: int, data: ConnectorInput, service: ConnectorServiceDep
) -> ConnectorRead:
    """Edit a connector; an empty API key keeps the stored one."""
    return _to_read(service.update_connector(connector_id, data))


@router.delete("/{connector_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_connector(connector_id: int, service: ConnectorServiceDep) -> None:
    """Delete a connector; batches made with it are kept."""
    service.delete_connector(connector_id)


@router.post("/{connector_id}/default")
def set_default_connector(connector_id: int, service: ConnectorServiceDep) -> ConnectorRead:
    """Make this connector the default one."""
    return _to_read(service.set_default(connector_id))


@router.post("/{connector_id}/test")
def test_connector(connector_id: int, service: ConnectorServiceDep) -> ConnectionTestResult:
    """Test a stored connector with a short request."""
    return service.test_connector(connector_id)


def _to_read(connector: Connector) -> ConnectorRead:
    return ConnectorRead.model_validate(connector)
