"""Data access for LLM connectors."""

from sqlalchemy import select, update

from app.models import Connector
from app.repositories.base import Repository


class ConnectorRepository(Repository[Connector]):
    """Connectors, with the rule that at most one of them is the default."""

    model = Connector

    def get_default(self) -> Connector | None:
        """Return the default connector, if one was chosen."""
        return self.session.scalars(select(Connector).where(Connector.is_default)).first()

    def get_by_name(self, name: str) -> Connector | None:
        """Return the connector with this name (names are unique)."""
        return self.session.scalars(select(Connector).where(Connector.name == name)).first()

    def set_default(self, connector: Connector) -> None:
        """Make `connector` the only default connector."""
        self.session.execute(
            update(Connector).where(Connector.id != connector.id).values(is_default=False)
        )
        connector.is_default = True
        self.session.flush()
