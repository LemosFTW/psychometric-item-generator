import json

from app.openapi import openapi_json


def test_given_no_env_file_when_dumping_openapi_then_every_route_group_is_described() -> None:
    # Given: no .env and no database are needed

    # When
    schema = json.loads(openapi_json())

    # Then
    paths = schema["paths"]
    for path in (
        "/api/health",
        "/api/scales",
        "/api/scales/{scale_id}/constructs",
        "/api/scales/{scale_id}/constructs/{construct_id}/batches",
        "/api/scales/{scale_id}/items",
        "/api/scales/{scale_id}/export",
        "/api/connectors",
    ):
        assert path in paths
    assert "ConnectorRead" in schema["components"]["schemas"]
