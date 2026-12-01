"""Translation of service errors into HTTP responses."""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.services.errors import ConflictError, NotFoundError, RuleViolationError, ServiceError

STATUS_BY_ERROR: dict[type[ServiceError], int] = {
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    RuleViolationError: status.HTTP_422_UNPROCESSABLE_CONTENT,
}


def register_error_handlers(app: FastAPI) -> None:
    """Answer every ServiceError with its status, its `code` and its message in `detail`."""
    app.add_exception_handler(ServiceError, _handle_service_error)  # type: ignore[arg-type]


async def _handle_service_error(_request: Request, error: ServiceError) -> JSONResponse:
    status_code = next(
        (code for kind, code in STATUS_BY_ERROR.items() if isinstance(error, kind)),
        status.HTTP_400_BAD_REQUEST,
    )
    return JSONResponse(
        status_code=status_code, content={"code": error.code, "detail": error.message}
    )
