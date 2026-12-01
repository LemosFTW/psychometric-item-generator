"""ConstructService rules checked without a database, through in-memory stores."""

from collections.abc import Sequence

import pytest

from app.models import Construct, Scale
from app.schemas.constructs import ConstructInput
from app.services.constructs import ConstructService
from app.services.errors import ConflictError, NotFoundError, RuleViolationError


class InMemoryConstructStore:
    """Satisfies ConstructStore with a plain dict; commit does nothing."""

    def __init__(self, *constructs: Construct) -> None:
        self.constructs = {construct.id: construct for construct in constructs}

    def get(self, entity_id: int) -> Construct | None:
        return self.constructs.get(entity_id)

    def list_by_scale(self, scale_id: int) -> Sequence[Construct]:
        return [c for c in self.constructs.values() if c.scale_id == scale_id]

    def get_by_acronym(self, scale_id: int, acronym: str) -> Construct | None:
        matches = (c for c in self.list_by_scale(scale_id) if c.acronym == acronym)
        return next(matches, None)

    def add(self, entity: Construct) -> Construct:
        entity.id = len(self.constructs) + 1
        self.constructs[entity.id] = entity
        return entity

    def delete(self, entity: Construct) -> None:
        del self.constructs[entity.id]

    def commit(self) -> None:
        pass


class SingleScaleFinder:
    """Satisfies ScaleFinder knowing only one scale."""

    def __init__(self, scale: Scale) -> None:
        self.scale = scale

    def get_scale(self, scale_id: int) -> Scale:
        if scale_id != self.scale.id:
            raise NotFoundError("scale_not_found", "Scale not found.")
        return self.scale


SCALE = Scale(id=1, name="Escala", item_language="pt-BR")


def make_service(*constructs: Construct) -> ConstructService:
    return ConstructService(InMemoryConstructStore(*constructs), SingleScaleFinder(SCALE))


def test_given_acronym_in_store_when_creating_construct_then_conflict_has_stable_code() -> None:
    # Given
    service = make_service(Construct(id=1, scale_id=SCALE.id, name="Autoeficácia", acronym="AE"))
    data = ConstructInput(name="Outro", acronym="ae")

    # When / Then
    with pytest.raises(ConflictError) as raised:
        service.create_construct(SCALE.id, data)
    assert raised.value.code == "construct_acronym_taken"


def test_given_unknown_scale_when_listing_constructs_then_finder_error_propagates() -> None:
    # Given
    service = make_service()

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        service.list_constructs(scale_id=2)
    assert raised.value.code == "scale_not_found"


def test_given_blank_definition_when_preparing_generation_then_rule_has_stable_code() -> None:
    # Given
    construct = Construct(id=1, scale_id=SCALE.id, name="Autoeficácia", acronym="AE")
    construct.definition = "   "
    service = make_service(construct)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        service.get_construct_for_generation(SCALE.id, construct.id)
    assert raised.value.code == "construct_without_definition"
