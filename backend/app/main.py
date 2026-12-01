"""Application factory. Run with `uvicorn app.main:create_app --factory`."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health
from app.core.config import Settings, load_settings
from app.core.crypto import SecretCipher
from app.core.database import Database

API_PREFIX = "/api"

def build_api_endpoint(**kargs: str) -> str:
    """Build the API endpoint URL from the given keyword arguments."""
    return f"{API_PREFIX}/" + "/".join(kargs.values())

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
    app.include_router(health.router, prefix=build_api_endpoint())
    return app
