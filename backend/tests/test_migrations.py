from pathlib import Path
from uuid import uuid4

import app.models  # noqa: F401
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.db.base import Base


def test_empty_database_upgrade(monkeypatch):
    name = "auth_migration_" + uuid4().hex
    admin = create_engine(
        settings.database_url.set(database="auth_test_db"),
        isolation_level="AUTOCOMMIT",
        poolclass=NullPool,
    )
    cfg = Config()
    cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))
    head = ScriptDirectory.from_config(cfg).get_current_head()
    assert head

    with admin.connect() as control:
        control.exec_driver_sql(f'CREATE DATABASE "{name}" TEMPLATE template0')
        try:
            monkeypatch.setattr(settings, "POSTGRES_DB", name)
            engine = create_engine(settings.database_url, poolclass=NullPool)
            with engine.connect() as conn:
                assert conn.exec_driver_sql("SELECT current_database()").scalar_one() == name
                assert inspect(conn).get_table_names() == []

            command.upgrade(cfg, "head")

            with engine.connect() as conn:
                ctx = MigrationContext.configure(
                    conn, opts={"compare_type": True, "compare_server_default": True}
                )
                assert ctx.get_current_heads() == (head,)
                schema = inspect(conn)
                assert set(schema.get_table_names()) == set(Base.metadata.tables) | {"alembic_version"}
                for table in Base.metadata.sorted_tables:
                    pk = schema.get_pk_constraint(table.name)
                    assert pk["constrained_columns"] == list(table.primary_key.columns.keys())
                assert compare_metadata(ctx, Base.metadata) == []
        finally:
            control.exec_driver_sql(f'DROP DATABASE "{name}"')
