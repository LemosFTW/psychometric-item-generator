"""Builders of valid entities, so each test only spells out what it is about."""

from typing import Any

from sqlalchemy.orm import Session

from app.models import Batch, BatchStatus, Connector, Construct, Item, ProviderType, Scale


def make_scale(session: Session, **overrides: Any) -> Scale:
    values: dict[str, Any] = {"name": "Escala de exemplo", "item_language": "pt-BR"}
    scale = Scale(**(values | overrides))
    session.add(scale)
    session.flush()
    return scale


def make_construct(session: Session, scale: Scale, **overrides: Any) -> Construct:
    values: dict[str, Any] = {
        "name": "Autoeficácia",
        "acronym": "AE",
        "definition": "Crença na própria capacidade de realizar uma tarefa.",
    }
    construct = Construct(scale=scale, **(values | overrides))
    session.add(construct)
    session.flush()
    return construct


def make_connector(session: Session, **overrides: Any) -> Connector:
    values: dict[str, Any] = {
        "name": "Modelo local",
        "provider_type": ProviderType.OPENAI_COMPATIBLE,
        "base_url": "http://localhost:11434/v1",
        "model": "llama3",
    }
    connector = Connector(**(values | overrides))
    session.add(connector)
    session.flush()
    return connector


def make_batch(
    session: Session, construct: Construct, connector: Connector | None = None, **overrides: Any
) -> Batch:
    values: dict[str, Any] = {
        "model_used": connector.model if connector else "llama3",
        "requested_count": 10,
        "prompt": "prompt",
        "status": BatchStatus.COMPLETED,
    }
    batch = Batch(construct=construct, connector=connector, **(values | overrides))
    session.add(batch)
    session.flush()
    return batch


def make_item(session: Session, batch: Batch, **overrides: Any) -> Item:
    construct = batch.construct
    construct.last_item_number += 1
    text = overrides.pop("text", f"Item {construct.last_item_number}")
    values: dict[str, Any] = {
        "code": f"{construct.acronym}{construct.last_item_number:02d}",
        "construct_id": construct.id,
        "original_text": text,
        "text": text,
    }
    item = Item(batch=batch, **(values | overrides))
    session.add(item)
    session.flush()
    return item
