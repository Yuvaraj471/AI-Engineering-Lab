import pytest

from app.dependencies import get_ai_service
from app.models import PlaygroundConversation, PlaygroundMessage
from app.rate_limiter import limiter
from app.schemas import AIResponse
from app.services.dashboard_auth_service import create_dashboard_session
from tests.test_playground_routes import authenticate_dashboard


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    limiter.reset()
    yield
    limiter.reset()


def test_create_conversation(playground_test_environment):
    client, db = playground_test_environment
    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty, conversation_history=None):
        assert conversation_history == []
        return AIResponse(
            topic="Python",
            explanation="Python is a programming language.",
            difficulty=difficulty,
            key_points=["Easy to learn"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    response = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Explain Python"
    assert len(data["messages"]) == 2
    assert data["messages"][0]["role"] == "user"
    assert data["messages"][1]["role"] == "assistant"
    assert "Python is a programming language" in data["messages"][1]["content"]

    assert db.query(PlaygroundConversation).count() == 1
    assert db.query(PlaygroundMessage).count() == 2


def test_list_and_retrieve_conversations(playground_test_environment):
    client, _db = playground_test_environment
    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty, conversation_history=None):
        return AIResponse(
            topic="Python",
            explanation="Python explanation.",
            difficulty=difficulty,
            key_points=["Readable"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    created = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]

    listed = client.get("/playground/conversations")
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["id"] == conversation_id

    retrieved = client.get(f"/playground/conversations/{conversation_id}")
    assert retrieved.status_code == 200
    assert retrieved.json()["id"] == conversation_id
    assert len(retrieved.json()["messages"]) == 2


def test_follow_up_uses_conversation_history(playground_test_environment):
    client, _db = playground_test_environment
    authenticate_dashboard(client)

    received_history = []

    async def mock_ai_service(message, difficulty, conversation_history=None):
        received_history.append(conversation_history)
        return AIResponse(
            topic="Python",
            explanation="Here is the follow-up explanation.",
            difficulty=difficulty,
            key_points=["Example included"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    created = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]

    response = client.post(
        f"/playground/conversations/{conversation_id}/messages",
        json={"message": "Give me an example"},
    )

    assert response.status_code == 200
    assert len(received_history) == 2

    history = received_history[1]
    assert len(history) == 2
    assert history[0]["role"] == "user"
    assert history[0]["content"] == "Explain Python"
    assert history[1]["role"] == "assistant"

    assert len(response.json()["messages"]) == 4
    assert response.json()["messages"][2]["content"] == "Give me an example"


def test_conversation_is_isolated_between_sessions(playground_test_environment):
    client, _db = playground_test_environment
    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty, conversation_history=None):
        return AIResponse(
            topic="Python",
            explanation="Python explanation.",
            difficulty=difficulty,
            key_points=["Readable"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    created = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]

    other_client = client.__class__(
        app,
        raise_server_exceptions=False,
    )
    other_client.cookies.set(
        "dashboard_session",
        create_dashboard_session(),
    )

    try:
        detail = other_client.get(f"/playground/conversations/{conversation_id}")
        listing = other_client.get("/playground/conversations")

        assert detail.status_code == 404
        assert listing.status_code == 200
        assert listing.json() == []
    finally:
        other_client.close()


def test_delete_conversation(playground_test_environment):
    client, db = playground_test_environment
    authenticate_dashboard(client)

    async def mock_ai_service(message, difficulty, conversation_history=None):
        return AIResponse(
            topic="Python",
            explanation="Python explanation.",
            difficulty=difficulty,
            key_points=["Readable"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    created = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]

    deleted = client.delete(f"/playground/conversations/{conversation_id}")
    assert deleted.status_code == 204

    retrieved = client.get(f"/playground/conversations/{conversation_id}")
    assert retrieved.status_code == 404

    assert db.query(PlaygroundConversation).count() == 0
    assert db.query(PlaygroundMessage).count() == 0


def test_conversations_require_dashboard_session(playground_test_environment):
    client, db = playground_test_environment

    response = client.get("/playground/conversations")

    assert response.status_code == 401
    assert db.query(PlaygroundConversation).count() == 0
    assert db.query(PlaygroundMessage).count() == 0


def test_failed_conversation_creation_does_not_persist_orphaned_records(
    playground_test_environment,
):
    client, db = playground_test_environment
    authenticate_dashboard(client)

    async def failing_ai_service(message, difficulty, conversation_history=None):
        raise RuntimeError("Mock Gemini service failure")

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: failing_ai_service

    response = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )

    assert response.status_code == 502
    assert db.query(PlaygroundConversation).count() == 0
    assert db.query(PlaygroundMessage).count() == 0


def test_failed_followup_does_not_persist_duplicate_user_message(
    playground_test_environment,
):
    client, db = playground_test_environment
    authenticate_dashboard(client)

    should_fail = {"value": False}

    async def mock_ai_service(message, difficulty, conversation_history=None):
        if should_fail["value"]:
            raise RuntimeError("Mock Gemini transient failure")
        return AIResponse(
            topic="Python",
            explanation=f"Answer for: {message}",
            difficulty=difficulty,
            key_points=["Key point"],
        )

    from app.main import app

    app.dependency_overrides[get_ai_service] = lambda: mock_ai_service

    created = client.post(
        "/playground/conversations",
        json={"message": "Explain Python", "difficulty": "Beginner"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]
    assert db.query(PlaygroundMessage).count() == 2

    should_fail["value"] = True
    failed_followup = client.post(
        f"/playground/conversations/{conversation_id}/messages",
        json={"message": "Give me an example"},
    )
    assert failed_followup.status_code == 502
    assert db.query(PlaygroundMessage).count() == 2

    should_fail["value"] = False
    retried_followup = client.post(
        f"/playground/conversations/{conversation_id}/messages",
        json={"message": "Give me an example"},
    )
    assert retried_followup.status_code == 200

    messages = retried_followup.json()["messages"]
    assert len(messages) == 4
    assert [m["role"] for m in messages] == [
        "user",
        "assistant",
        "user",
        "assistant",
    ]
    followup_user_messages = [
        m for m in messages if m["content"] == "Give me an example"
    ]
    assert len(followup_user_messages) == 1
