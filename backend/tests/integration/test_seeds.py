import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import Database
from app.models import Construct, Scale
from app.seeds import DEMO_SCALE, seed_demo
from app.seeds.__main__ import main


def count(session: Session, model: type[Scale] | type[Construct]) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def test_given_empty_database_when_seeding_then_demo_scale_with_two_ready_constructs(
    session: Session,
) -> None:
    # Given: no data

    # When
    result = seed_demo(session)

    # Then
    scale = session.get(Scale, result.scale_id)
    assert result.created is True
    assert scale is not None
    assert scale.name == DEMO_SCALE.name
    assert [construct.acronym for construct in scale.constructs] == ["PL", "EN"]
    assert all(construct.accepts_batches for construct in scale.constructs)


def test_given_seeded_database_when_seeding_again_then_nothing_is_duplicated(
    session: Session,
) -> None:
    # Given
    first = seed_demo(session)

    # When
    second = seed_demo(session)

    # Then
    assert (second.created, second.scale_id) == (False, first.scale_id)
    assert (count(session, Scale), count(session, Construct)) == (1, 2)


def test_given_user_edited_demo_construct_when_seeding_again_then_edit_is_kept(
    session: Session,
) -> None:
    # Given
    result = seed_demo(session)
    scale = session.get(Scale, result.scale_id)
    assert scale is not None
    scale.constructs[0].definition = "Definição ajustada pelo pesquisador."
    session.commit()

    # When
    seed_demo(session)

    # Then
    session.expire_all()
    assert scale.constructs[0].definition == "Definição ajustada pelo pesquisador."


def test_given_migrated_database_when_running_command_twice_then_it_reports_each_outcome(
    database: Database, capsys: pytest.CaptureFixture[str]
) -> None:
    # Given: the `database` fixture already has every table

    # When
    codes = [main(database), main(database)]

    # Then
    assert codes == [0, 0]
    output = capsys.readouterr().out.splitlines()
    assert output[0].startswith("Created demo scale")
    assert output[1].startswith("Already present: demo scale")


def test_given_database_without_tables_when_running_command_then_hint_to_migrate(
    capsys: pytest.CaptureFixture[str],
) -> None:
    # Given: a database where the migrations never ran
    database = Database("sqlite:///:memory:")

    # When
    code = main(database)

    # Then
    assert code == 1
    assert "alembic upgrade head" in capsys.readouterr().err
