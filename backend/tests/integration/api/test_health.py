from fastapi.testclient import TestClient


def test_given_running_app_when_requesting_health_then_reports_app_and_database_ok(
    client: TestClient,
) -> None:
    # Given: the application from the `client` fixture, with an in-memory database

    # When
    response = client.get("/api/health")

    # Then
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
