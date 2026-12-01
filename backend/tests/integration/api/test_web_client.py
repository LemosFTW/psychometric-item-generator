from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.database import Database
from app.main import create_app


@pytest.fixture
def client_with_web_client(settings: Settings, database: Database, tmp_path: Path) -> TestClient:
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<div id=root></div>", encoding="utf-8")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)", encoding="utf-8")
    app = create_app(settings.model_copy(update={"frontend_dist": tmp_path}), database)
    return TestClient(app)


@pytest.mark.parametrize("path", ["/", "/escalas", "/escalas/1/construtos/2/gerar"])
def test_given_built_client_when_opening_a_client_route_then_the_app_page_is_served(
    client_with_web_client: TestClient, path: str
) -> None:
    # Given: frontend/dist with index.html

    # When
    response = client_with_web_client.get(path)

    # Then
    assert response.status_code == 200
    assert response.text == "<div id=root></div>"


def test_given_built_client_when_asking_an_asset_then_the_file_is_served(
    client_with_web_client: TestClient,
) -> None:
    # Given: frontend/dist/assets/app.js

    # When
    response = client_with_web_client.get("/assets/app.js")

    # Then
    assert response.text == "console.log(1)"


def test_given_built_client_when_calling_the_api_then_the_api_still_answers(
    client_with_web_client: TestClient,
) -> None:
    # Given: the client is mounted at /

    # When
    health = client_with_web_client.get("/api/health")
    missing = client_with_web_client.get("/api/does-not-exist")

    # Then: the API wins, and a missing API route is a JSON 404, not the web page
    assert health.json() == {"status": "ok", "database": "ok"}
    assert missing.status_code == 404
    assert missing.headers["content-type"].startswith("application/json")


def test_given_no_built_client_when_opening_root_then_404(client: TestClient) -> None:
    # Given: the `client` fixture has no frontend_dist

    # When
    response = client.get("/escalas")

    # Then
    assert response.status_code == 404
