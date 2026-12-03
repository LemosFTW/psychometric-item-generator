"""Keeps the step-by-step documentation of the algorithms in sync with the code.

A function whose docstring has a "Steps:" list must mark where each main step starts with a
comment such as `# 2.` (or `# 2.1.`, `# 3. and 4.`). Sub-steps may be marked in a helper.
"""

import ast
import re
from pathlib import Path

import pytest

APP_DIR = Path(__file__).resolve().parents[2] / "app"
STEP_IN_DOCSTRING = re.compile(r"^\s*(\d+)(?:\.\d+)*\.\s", re.MULTILINE)
STEP_NUMBER = re.compile(r"\b(\d+)(?:\.\d+)*\.")


def documented_functions() -> list[tuple[str, ast.FunctionDef, str]]:
    found = []
    for path in sorted(APP_DIR.rglob("*.py")):
        source = path.read_text(encoding="utf-8")
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.FunctionDef) and "Steps:" in (ast.get_docstring(node) or ""):
                name = f"{path.relative_to(APP_DIR)}::{node.name}"
                found.append((name, node, source))
    return found


DOCUMENTED = documented_functions()


def test_given_app_code_when_collecting_documented_algorithms_then_some_are_found() -> None:
    # Given: the app package

    # When
    names = [name for name, _, _ in DOCUMENTED]

    # Then: guards against the collector silently finding nothing
    assert "services/batch_runner.py::run_batch" in names


@pytest.mark.parametrize(
    ("node", "source"),
    [(node, source) for _, node, source in DOCUMENTED],
    ids=[name for name, _, _ in DOCUMENTED],
)
def test_given_function_with_steps_when_reading_its_body_then_every_main_step_is_marked(
    node: ast.FunctionDef, source: str
) -> None:
    # Given
    docstring = ast.get_docstring(node) or ""
    steps = set(STEP_IN_DOCSTRING.findall(docstring.split("Steps:", 1)[1]))
    after_docstring = node.body[0].end_lineno or node.lineno
    body = source.splitlines()[after_docstring : node.end_lineno]

    # When: step numbers found in the comments of the body ("# 2.1.", "# 3. and 4.")
    comments = [line.split("#", 1)[1] for line in body if "#" in line]
    marked = {number for comment in comments for number in STEP_NUMBER.findall(comment)}

    # Then
    assert steps <= marked, f"steps without a '# N.' marker: {sorted(steps - marked)}"
