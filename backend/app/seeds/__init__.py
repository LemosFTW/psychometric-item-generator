"""Demo data. Run `uv run python -m app.seeds` after the migrations."""

from app.seeds.demo import DEMO_CONSTRUCTS, DEMO_SCALE, SeedResult, seed_demo

__all__ = ["DEMO_CONSTRUCTS", "DEMO_SCALE", "SeedResult", "seed_demo"]
