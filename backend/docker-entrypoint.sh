#!/bin/sh
# Start the backend in the container.
#
# Steps:
#   1. Bring the database up to date (creates it on the first start). A missing or invalid
#      SECRET_KEY stops here with a clear message in `docker compose logs`.
#   2. Serve the API; `exec` lets uvicorn receive the stop signal from Docker directly.
set -e

# 1.
alembic upgrade head

# 2.
exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips='*'
