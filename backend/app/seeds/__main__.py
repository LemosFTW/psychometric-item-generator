"""Command `python -m app.seeds`: load the demo scale into the configured database."""

import sys

from sqlalchemy.exc import OperationalError

from app.core.config import ConfigurationError, load_settings
from app.core.database import Database
from app.seeds.demo import seed_demo


def main(database: Database | None = None) -> int:
    """Run the seed and return the exit code; tests pass their own database.

    Steps:
        1. Connect to the database of the settings (.env), unless one is given; invalid
           settings are reported without a traceback.
        2. Run the demo seed in one session.
        3. Report the outcome. A database without tables gets a hint to run the
           migrations first.
    """
    # 1.
    try:
        database = database or Database(load_settings().database_url)
    except ConfigurationError as error:
        print(error, file=sys.stderr)
        return 1
    # 2.
    try:
        for session in database.session():
            result = seed_demo(session)
    except OperationalError:
        # 3.
        print(
            "The database has no tables yet; run `uv run alembic upgrade head` first.",
            file=sys.stderr,
        )
        return 1
    # 3.
    outcome = "Created" if result.created else "Already present:"
    print(f"{outcome} demo scale (id {result.scale_id}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
