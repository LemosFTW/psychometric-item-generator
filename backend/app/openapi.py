"""Command `python -m app.openapi`: print the API's OpenAPI schema as JSON.

The web client generates its TypeScript types from this schema (`npm run api:types`), so
both sides describe the same requests and responses.
"""

import json
import sys

from cryptography.fernet import Fernet
from pydantic import SecretStr

from app.core.config import Settings
from app.main import create_app


def openapi_json() -> str:
    """Return the schema of the application's routes.

    The app is built with throwaway settings: describing the routes needs no real secret
    key or database, so the command works on a fresh checkout without a .env file.
    """
    settings = Settings(
        _env_file=None,
        secret_key=SecretStr(Fernet.generate_key().decode()),
        database_url="sqlite:///:memory:",
    )
    return json.dumps(create_app(settings).openapi(), indent=2, ensure_ascii=False)


if __name__ == "__main__":
    sys.stdout.write(openapi_json() + "\n")
