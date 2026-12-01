"""Command `python -m app`: start the program without Docker (manual install).

It brings the database up to date and serves the API, and the web client too when
frontend/dist was built, on the HOST and PORT of the .env file.
"""

import sys
from pathlib import Path

import uvicorn
from alembic import command
from alembic.config import Config

from app.core.config import ConfigurationError, Settings, load_settings

ALEMBIC_INI = Path(__file__).resolve().parent.parent / "alembic.ini"


def main() -> int:
    """Start the program and return the exit code.

    Steps:
        1. Read the settings (.env); invalid settings are reported without a traceback.
        2. Apply the pending database migrations (creates the database the first time).
        3. Serve the application on HOST:PORT until it is stopped.
    """
    # 1.
    try:
        settings = load_settings()
    except ConfigurationError as error:
        print(error, file=sys.stderr)
        return 1
    # 2.
    migrate()
    # 3.
    serve(settings)
    return 0


def migrate() -> None:
    """Run `alembic upgrade head` with the project's alembic.ini."""
    command.upgrade(Config(str(ALEMBIC_INI)), "head")


def serve(settings: Settings) -> None:
    """Serve the application factory with uvicorn."""
    uvicorn.run("app.main:create_app", factory=True, host=settings.host, port=settings.port)


if __name__ == "__main__":
    raise SystemExit(main())
