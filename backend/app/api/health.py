"""Health check used by Docker and by the installation guide."""

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import text

from app.api.dependencies import SessionDep

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """Status of the application and of its database connection."""

    status: str
    database: str


@router.get("/health")
def health(session: SessionDep) -> HealthResponse:
    """Confirm that the server is up and the database answers a trivial query."""
    session.execute(text("SELECT 1"))
    return HealthResponse(status="ok", database="ok")
