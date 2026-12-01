"""Demo data: a generic example scale with two constructs, to try the program right away.

The content is the researcher's kind of data (a scale written in Portuguese), so it is in
Portuguese. Definitions and reference items were written for this demo; none come from a
published scale or from the Cognitive Debt Scale.
"""

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.repositories import ConstructRepository, ScaleRepository
from app.schemas.constructs import ConstructInput
from app.schemas.scales import ScaleInput
from app.services.constructs import ConstructService
from app.services.scales import ScaleService

DEMO_SCALE = ScaleInput(
    name="Exemplo: autoeficácia docente no ensino híbrido",
    description=(
        "Escala de demonstração que acompanha o programa. Pode ser editada ou excluída livremente."
    ),
    objective=(
        "Medir a crença de professores do ensino fundamental na própria capacidade de "
        "conduzir aulas no ensino híbrido."
    ),
    item_language="pt-BR",
)

DEMO_CONSTRUCTS = (
    ConstructInput(
        name="Autoeficácia no planejamento",
        acronym="PL",
        definition=(
            "Crença do professor na própria capacidade de planejar aulas que combinem "
            "atividades presenciais e a distância, escolhendo recursos digitais adequados aos "
            "objetivos de aprendizagem."
        ),
        reference_examples=[
            "Consigo organizar uma sequência de aulas que alterna encontros presenciais e "
            "atividades on-line.",
            "Sei escolher uma ferramenta digital que ajude meus alunos a atingir o objetivo "
            "da aula.",
        ],
        item_referent="indivíduo (o próprio professor)",
    ),
    ConstructInput(
        name="Autoeficácia no engajamento dos alunos",
        acronym="EN",
        definition=(
            "Crença do professor na própria capacidade de manter os alunos participativos e "
            "motivados tanto nas atividades presenciais quanto nas atividades a distância."
        ),
        reference_examples=[
            "Consigo fazer com que os alunos participem das atividades on-line sem precisar "
            "cobrá-los o tempo todo.",
        ],
        item_referent="indivíduo (o próprio professor)",
    ),
)


@dataclass(frozen=True)
class SeedResult:
    """Outcome of a seed run."""

    scale_id: int
    created: bool


def seed_demo(session: Session) -> SeedResult:
    """Create the demo scale and its constructs, unless the scale is already there.

    Steps:
        1. Look for a scale with the demo name; if found, stop without changing it, so
           running the seed again never duplicates data or undoes the user's edits.
        2. Create the scale through ScaleService, with the same validation as the API.
        3. Create each construct through ConstructService (unique acronyms, definitions).
    """
    scale_repository = ScaleRepository(session)
    scales = ScaleService(scale_repository)
    constructs = ConstructService(ConstructRepository(session), scales)
    # 1.
    existing = scale_repository.get_by_name(DEMO_SCALE.name)
    if existing is not None:
        return SeedResult(scale_id=existing.id, created=False)
    # 2.
    scale = scales.create_scale(DEMO_SCALE)
    # 3.
    for construct in DEMO_CONSTRUCTS:
        constructs.create_construct(scale.id, construct)
    return SeedResult(scale_id=scale.id, created=True)
