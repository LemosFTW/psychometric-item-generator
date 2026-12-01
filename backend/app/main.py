"""Application factory. Run with `uvicorn app.main:create_app --factory`."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import batches, connectors, constructs, health, items, scales
from app.api.batch_jobs import BatchJobs
from app.api.errors import register_error_handlers
from app.connectors import ConnectorRegistry
from app.core.config import Settings, load_settings
from app.core.crypto import SecretCipher
from app.core.database import Database

API_PREFIX = "/api"
# Each router declares its own prefix (e.g. "/scales"); all of them live under API_PREFIX.
ROUTERS: list[APIRouter] = [
    health.router,
    scales.router,
    constructs.router,
    batches.router,
    items.router,
    connectors.router,
]


def create_app(
    settings: Settings | None = None,
    database: Database | None = None,
    connector_registry: ConnectorRegistry | None = None,
) -> FastAPI:
    """Build the FastAPI application.

    Tests pass their own settings, database and connector registry (one whose HTTP client
    answers without network).
    """
    settings = settings or load_settings()

    app = FastAPI(title="Psychometric Item Generator", lifespan=_lifespan)
    app.state.settings = settings
    app.state.database = database or Database(settings.database_url)
    app.state.cipher = SecretCipher(settings.secret_key.get_secret_value())
    app.state.connector_registry = connector_registry or ConnectorRegistry(httpx.Client())
    app.state.batch_jobs = BatchJobs(
        app.state.database, app.state.cipher, app.state.connector_registry
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    for router in ROUTERS:
        app.include_router(router, prefix=API_PREFIX)
    return app


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    jobs: BatchJobs = app.state.batch_jobs
    jobs.fail_interrupted()
    yield
    # The connectors share one HTTP client (connection pooling); close it on shutdown.
    registry: ConnectorRegistry = app.state.connector_registry
    registry.http_client.close()
