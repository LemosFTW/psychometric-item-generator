"""Serves the built web client (frontend/dist) from the backend, for the manual install.

With Docker the web client has its own server (nginx); without it, `npm run build` plus
the backend alone give the whole program on one port.
"""

from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope


class SinglePageApp(StaticFiles):
    """Static files of a single-page app: unknown paths get index.html.

    The client's own routes (such as /escalas/1) exist only in the browser, so a reload on
    one of them must receive the app. Paths under /api never do: a missing API route keeps
    its 404, so the API never answers with a web page.
    """

    async def get_response(self, path: str, scope: Scope) -> Response:
        """Serve the file at `path`, or index.html for a client route.

        Steps:
            1. Serve the file if it exists (scripts, styles, fonts, index.html itself).
            2. On "not found", outside /api: serve index.html so the client shows the page.
            3. Anything else (an /api path, other errors) keeps its error.
        """
        try:
            # 1.
            return await super().get_response(path, scope)
        except HTTPException as error:
            # 2.
            if error.status_code == 404 and not _is_api(path):
                return await super().get_response("index.html", scope)
            # 3.
            raise


def _is_api(path: str) -> bool:
    return path == "api" or path.startswith("api/")
