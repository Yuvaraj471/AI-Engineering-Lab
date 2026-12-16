from sqlalchemy import inspect

from app.database import engine
from app.models import PlaygroundConversation, PlaygroundMessage


def migrate():
    tables_to_create = [
        PlaygroundConversation.__table__,
        PlaygroundMessage.__table__,
    ]

    with engine.begin() as connection:
        inspector = inspect(connection)
        existing_tables = set(inspector.get_table_names())

        for table in tables_to_create:
            if table.name in existing_tables:
                print(f"Already exists: {table.name}")
                continue

            table.create(
                bind=connection,
                checkfirst=True,
            )

            print(f"Created table: {table.name}")

    print("Playground database migration completed successfully.")


if __name__ == "__main__":
    migrate()
