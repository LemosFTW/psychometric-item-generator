# Backend: FastAPI served by uvicorn. The database migrations run every time it starts.
FROM python:3.12-slim

# uv installs the locked dependencies (uv.lock) exactly as in development.
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /usr/local/bin/uv

ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/srv/venv \
    PATH="/srv/venv/bin:$PATH"

# The code lives in /srv/backend, so the program's root is /srv and its data folder is
# /srv/data, where docker-compose.yml mounts the project's data/ folder.
WORKDIR /srv/backend

# Dependencies first, so changing the code does not reinstall them. The postgres extra is
# included so DATABASE_URL may point to PostgreSQL without rebuilding.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project --extra postgres

COPY alembic.ini ./
COPY alembic ./alembic
COPY app ./app
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=2)"

ENTRYPOINT ["docker-entrypoint.sh"]
