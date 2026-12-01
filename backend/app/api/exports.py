"""Route of the item export (F6, RF10)."""

from fastapi import APIRouter, Response

from app.api.dependencies import ExportServiceDep
from app.services.exports import ExportScope

router = APIRouter(prefix="/scales/{scale_id}/export", tags=["export"])


@router.get("")
def export_items(
    scale_id: int,
    service: ExportServiceDep,
    format: str = "xlsx",
    scope: ExportScope = ExportScope.APPROVED,
) -> Response:
    """Download the items of the scale as XLSX or CSV (Tarefa 8)."""
    exported = service.export(scale_id, format, scope)
    return Response(
        content=exported.content,
        media_type=exported.media_type,
        headers={"Content-Disposition": f'attachment; filename="{exported.filename}"'},
    )
