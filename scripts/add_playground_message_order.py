from sqlalchemy import inspect, text

from app.database import engine

TABLE_NAME = "playground_messages"
COLUMN_NAME = "message_order"
CONSTRAINT_NAME = "uq_playground_message_order"


def migrate():
    with engine.begin() as connection:
        inspector = inspect(connection)
        existing_tables = set(inspector.get_table_names())

        if TABLE_NAME not in existing_tables:
            raise RuntimeError(f"Required table does not exist: {TABLE_NAME}")

        columns = {column["name"] for column in inspector.get_columns(TABLE_NAME)}

        if COLUMN_NAME not in columns:
            connection.execute(text("""
                    ALTER TABLE playground_messages
                    ADD COLUMN message_order INTEGER
                    """))
            print("Added message_order column.")

        else:
            print("message_order column already exists.")

        # Preserve existing order and assign positions to
        # any messages that still have a NULL message_order.
        connection.execute(text("""
                WITH numbered_messages AS (
                    SELECT
                        id,
                        conversation_id,
                        ROW_NUMBER() OVER (
                            PARTITION BY conversation_id
                            ORDER BY created_at ASC, id ASC
                        ) AS row_number
                    FROM playground_messages
                    WHERE message_order IS NULL
                ),
                existing_max AS (
                    SELECT
                        conversation_id,
                        COALESCE(MAX(message_order), 0) AS max_order
                    FROM playground_messages
                    GROUP BY conversation_id
                )
                UPDATE playground_messages AS messages
                SET message_order =
                    COALESCE(existing_max.max_order, 0)
                    + numbered_messages.row_number
                FROM numbered_messages
                LEFT JOIN existing_max
                    ON existing_max.conversation_id =
                       numbered_messages.conversation_id
                WHERE messages.id = numbered_messages.id
                """))

        print("Existing messages assigned sequential order.")

        # Enforce NOT NULL after backfilling existing records.
        connection.execute(text("""
                ALTER TABLE playground_messages
                ALTER COLUMN message_order SET NOT NULL
                """))

        print("message_order is now NOT NULL.")

        # Add the unique constraint only if it is missing.
        inspector = inspect(connection)

        existing_constraints = {
            constraint["name"]
            for constraint in inspector.get_unique_constraints(TABLE_NAME)
        }

        if CONSTRAINT_NAME not in existing_constraints:
            connection.execute(text("""
                    ALTER TABLE playground_messages
                    ADD CONSTRAINT uq_playground_message_order
                    UNIQUE (conversation_id, message_order)
                    """))

            print("Created unique message ordering constraint.")

        else:
            print("Unique message ordering constraint already exists.")

    print("Playground message ordering migration completed.")


if __name__ == "__main__":
    migrate()
