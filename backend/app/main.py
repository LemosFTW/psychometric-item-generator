"""Application factory. Run with `uvicorn app.main:create_app --factory`."""

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import constructs, health, scales
from app.api.errors import register_error_handlers
from app.core.config import Settings, load_settings
from app.core.crypto import SecretCipher
from app.core.database import Database

API_PREFIX = "/api"
# Each router declares its own prefix (e.g. "/scales"); all of them live under API_PREFIX.
ROUTERS: list[APIRouter] = [health.router, scales.router, constructs.router]


def create_app(settings: Settings | None = None, database: Database | None = None) -> FastAPI:
    """Build the FastAPI application; tests pass their own settings and database."""
    settings = settings or load_settings()

    app = FastAPI(title="Gerador de Itens para Construção de Escalas Psicométricas")
    app.state.settings = settings
    app.state.database = database or Database(settings.database_url)
    app.state.cipher = SecretCipher(settings.secret_key.get_secret_value())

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
