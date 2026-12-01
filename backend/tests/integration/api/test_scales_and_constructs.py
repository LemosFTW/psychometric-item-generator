from typing import Any

from fastapi.testclient import TestClient

SCALE = {
    "name": "Escala de exemplo",
    "description": "Descrição",
    "objective": "Objetivo",
    "item_language": "pt-BR",
}
CONSTRUCT = {
    "name": "Autoeficácia",
    "acronym": "ae",
    "definition": "Crença na própria capacidade de realizar uma tarefa.",
    "reference_examples": ["Sinto-me capaz de resolver problemas difíceis."],
    "item_referent": "indivíduo",
}


def create_scale(client: TestClient) -> dict[str, Any]:
    response = client.post("/api/scales", json=SCALE)
    assert response.status_code == 201
    scale: dict[str, Any] = response.json()
    return scale


def constructs_url(scale_id: int) -> str:
    return f"/api/scales/{scale_id}/constructs"


def test_given_scale_data_when_posting_scale_then_it_is_created_and_listed(
    client: TestClient,
) -> None:
    # Given
    data = SCALE

    # When
    response = client.post("/api/scales", json=data)

    # Then
    assert response.status_code == 201
    body = response.json()
    assert {key: body[key] for key in data} == data
    assert client.get("/api/scales").json() == [body]


def test_given_scale_when_putting_new_data_then_scale_is_edited(client: TestClient) -> None:
    # Given
    scale = create_scale(client)

    # When
    response = client.put(
        f"/api/scales/{scale['id']}", json=SCALE | {"name": "Outro nome", "objective": ""}
    )

    # Then
    assert response.status_code == 200
    assert response.json()["name"] == "Outro nome"
    assert response.json()["objective"] is None


def test_given_scale_with_constructs_when_deleting_scale_then_scale_and_constructs_are_gone(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)
    client.post(constructs_url(scale["id"]), json=CONSTRUCT)

    # When
    response = client.delete(f"/api/scales/{scale['id']}")

    # Then
    assert response.status_code == 204
    assert client.get(f"/api/scales/{scale['id']}").status_code == 404
    assert client.get(constructs_url(scale["id"])).status_code == 404


def test_given_missing_scale_when_getting_it_then_404_has_code_and_message(
    client: TestClient,
) -> None:
    # Given: no scale stored

    # When
    response = client.get("/api/scales/999")

    # Then
    assert response.status_code == 404
    assert response.json() == {"code": "scale_not_found", "detail": "Scale not found."}


def test_given_blank_scale_name_when_posting_scale_then_request_is_rejected(
    client: TestClient,
) -> None:
    # Given
    data = SCALE | {"name": "  "}

    # When
    response = client.post("/api/scales", json=data)

    # Then
    assert response.status_code == 422


def test_given_scale_when_posting_construct_then_it_is_created_ready_for_generation(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)

    # When
    response = client.post(constructs_url(scale["id"]), json=CONSTRUCT)

    # Then
    assert response.status_code == 201
    body = response.json()
    assert body["scale_id"] == scale["id"]
    assert body["acronym"] == "AE"
    assert body["reference_examples"] == CONSTRUCT["reference_examples"]
    assert body["accepts_batches"] is True
    assert client.get(constructs_url(scale["id"])).json() == [body]


def test_given_construct_without_definition_when_posting_then_it_cannot_receive_batches(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)

    # When
    response = client.post(constructs_url(scale["id"]), json=CONSTRUCT | {"definition": ""})

    # Then
    assert response.status_code == 201
    assert response.json()["definition"] is None
    assert response.json()["accepts_batches"] is False


def test_given_acronym_already_used_when_posting_construct_then_409_explains_the_conflict(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)
    client.post(constructs_url(scale["id"]), json=CONSTRUCT)

    # When
    response = client.post(
        constructs_url(scale["id"]), json=CONSTRUCT | {"name": "Outro", "acronym": "AE"}
    )

    # Then
    assert response.status_code == 409
    assert response.json()["code"] == "construct_acronym_taken"


def test_given_construct_when_putting_new_definition_then_construct_is_edited(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)
    construct = client.post(constructs_url(scale["id"]), json=CONSTRUCT).json()

    # When
    response = client.put(
        f"{constructs_url(scale['id'])}/{construct['id']}",
        json=CONSTRUCT | {"definition": "Definição revisada."},
    )

    # Then
    assert response.status_code == 200
    assert response.json()["definition"] == "Definição revisada."


def test_given_construct_of_other_scale_when_getting_it_then_404(client: TestClient) -> None:
    # Given
    scale = create_scale(client)
    other_scale = create_scale(client)
    construct = client.post(constructs_url(scale["id"]), json=CONSTRUCT).json()

    # When
    response = client.get(f"{constructs_url(other_scale['id'])}/{construct['id']}")

    # Then
    assert response.status_code == 404


def test_given_construct_when_deleting_it_then_scale_lists_no_constructs(
    client: TestClient,
) -> None:
    # Given
    scale = create_scale(client)
    construct = client.post(constructs_url(scale["id"]), json=CONSTRUCT).json()

    # When
    response = client.delete(f"{constructs_url(scale['id'])}/{construct['id']}")

    # Then
    assert response.status_code == 204
    assert client.get(constructs_url(scale["id"])).json() == []
