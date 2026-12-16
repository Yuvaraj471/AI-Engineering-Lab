from sqlalchemy import inspect, text

from app.database import engine

MIGRATION_COLUMNS = {
    "status": "VARCHAR(20) NOT NULL DEFAULT 'success'",
    "response_time": "FLOAT NOT NULL DEFAULT 0",
    "status_code": "INTEGER NOT NULL DEFAULT 200",
    "ai_service_failure": "BOOLEAN NOT NULL DEFAULT FALSE",
}


def migrate():
    with engine.begin() as connection:
        inspector = inspect(connection)

        if "ai_request_logs" not in inspector.get_table_names():
            raise RuntimeError(
                "Table ai_request_logs does not exist. " "Migration cancelled."
            )

        existing_columns = {
            column["name"] for column in inspector.get_columns("ai_request_logs")
        }

        for column_name, definition in MIGRATION_COLUMNS.items():
            if column_name in existing_columns:
                print(f"Already exists: {column_name}")
                continue

            statement = (
                f"ALTER TABLE ai_request_logs " f"ADD COLUMN {column_name} {definition}"
            )

            connection.execute(text(statement))
            print(f"Added column: {column_name}")

    print("Database migration completed successfully.")


if __name__ == "__main__":
    migrate()
