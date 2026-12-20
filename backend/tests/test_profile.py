import uuid
from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.db.models import UserRole
from app.deps import get_db
from app.main import app
from app.security import current_user


def _make_user(role: UserRole = UserRole.STUDENT):
    return SimpleNamespace(
        id=uuid.uuid4(),
        email="student@student.tce.edu" if role == UserRole.STUDENT else "faculty@tce.edu",
        name="Original Name",
        role=role,
        register_no="22CS001",
        roll_no=None,
        date_of_birth=None,
        semester=None,
        department=None,
        section=None,
        phone=None,
        designation=None,
        is_active=True,
    )


def _mock_db(user_obj):
    db = MagicMock()
    audit_rows = []

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        name = getattr(model, "__name__", str(model))
        if name == "User":
            q.first.return_value = user_obj
        else:
            q.first.return_value = None
        return q

    def add_side_effect(obj):
        if getattr(obj, "entity", None) == "users":
            audit_rows.append(obj)

    db.query.side_effect = query_side_effect
    db.add.side_effect = add_side_effect
    return db, audit_rows


def test_patch_me_updates_student_profile_and_writes_audit():
    user = _make_user(UserRole.STUDENT)
    db, audit_rows = _mock_db(user)

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
    }
    try:
        client = TestClient(app)
        res = client.patch(
            "/api/v1/me",
            json={
                "name": "  Arjun Kumar  ",
                "register_no": "917722C001",
                "roll_no": "22CS001",
                "date_of_birth": "2004-05-14",
                "semester": 6,
                "department": "CSE",
                "section": "A",
                "phone": "9876543210",
                "role": "ADMIN",
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["name"] == "Arjun Kumar"
        assert body["register_no"] == "917722C001"
        assert body["roll_no"] == "22CS001"
        assert body["date_of_birth"] == "2004-05-14"
        assert body["semester"] == 6
        assert body["department"] == "CSE"
        assert body["section"] == "A"
        assert body["phone"] == "9876543210"
        assert body["role"] == "STUDENT"
        assert user.date_of_birth == date(2004, 5, 14)
        assert len(audit_rows) == 1
        assert audit_rows[0].action == "USER_PROFILE_UPDATE"
    finally:
        app.dependency_overrides.clear()


def test_patch_me_updates_faculty_profile_and_clears_empty_strings():
    user = _make_user(UserRole.FACULTY)
    user.section = "B"
    db, audit_rows = _mock_db(user)

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
    }
    try:
        client = TestClient(app)
        res = client.patch(
            "/api/v1/me",
            json={
                "name": "Dr. Kavitha R",
                "department": "CSE",
                "designation": "Associate Professor",
                "section": "   ",
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["name"] == "Dr. Kavitha R"
        assert body["department"] == "CSE"
        assert body["designation"] == "Associate Professor"
        assert body["section"] is None
        assert len(audit_rows) == 1
    finally:
        app.dependency_overrides.clear()


def test_patch_me_rejects_blank_name():
    user = _make_user(UserRole.STUDENT)
    db, _ = _mock_db(user)

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
    }
    try:
        client = TestClient(app)
        res = client.patch("/api/v1/me", json={"name": "   "})
        assert res.status_code == 400
    finally:
        app.dependency_overrides.clear()


def test_patch_me_requires_authentication():
    client = TestClient(app)
    res = client.patch("/api/v1/me", json={"name": "Test"})
    assert res.status_code == 401
