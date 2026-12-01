"""Application factory. Run with `uvicorn app.main:create_app --factory`."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import batches, connectors, constructs, exports, health, items, scales
from app.api.batch_jobs import BatchJobs
from app.api.errors import register_error_handlers
from app.connectors import ConnectorRegistry
from app.core.config import Settings, load_settings
from app.core.crypto import SecretCipher
from app.core.database import Database
from app.core.web_client import SinglePageApp

API_PREFIX = "/api"
# Each router declares its own prefix (e.g. "/scales"); all of them live under API_PREFIX.
ROUTERS: list[APIRouter] = [
    health.router,
    scales.router,
    constructs.router,
    batches.router,
    items.router,
    exports.router,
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

    Steps:
        1. Read the settings (from .env) unless given; a missing SECRET_KEY stops here.
        2. Create the long-lived objects and keep them in `app.state`, where the
           dependencies find them: database, cipher, connector registry, batch runner.
        3. Allow the web client's origin (CORS).
        4. Register the translation of service errors into HTTP answers.
        5. Mount every router under /api.
        6. If the web client was built (frontend/dist), serve it at /, after the API.
    On startup the lifespan fails batches left running; on shutdown it closes the HTTP
    client of the connectors.
    """
    # 1.
    settings = settings or load_settings()

    # 2.
    app = FastAPI(title="Psychometric Item Generator", lifespan=_lifespan)
    app.state.settings = settings
    app.state.database = database or Database(settings.database_url)
    app.state.cipher = SecretCipher(settings.secret_key.get_secret_value())
    app.state.connector_registry = connector_registry or ConnectorRegistry(httpx.Client())
    app.state.batch_jobs = BatchJobs(
        app.state.database, app.state.cipher, app.state.connector_registry
    )

    # 3.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    # 4.
    register_error_handlers(app)
    # 5.
    for router in ROUTERS:
        app.include_router(router, prefix=API_PREFIX)
    # 6.
    dist = settings.frontend_dist
    if dist is not None and (dist / "index.html").is_file():
        app.mount("/", SinglePageApp(directory=dist, html=True), name="web-client")
    return app


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    jobs: BatchJobs = app.state.batch_jobs
    jobs.fail_interrupted()
    yield
    # The connectors share one HTTP client (connection pooling); close it on shutdown.
    registry: ConnectorRegistry = app.state.connector_registry
    registry.http_client.close()
