import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.db.models import UserRole
from app.deps import get_db
from app.main import app
from app.security import current_user, hash_password


def test_login_accepts_student_domain_for_student_and_faculty_domain_for_faculty():
    pw_hash = hash_password("testuser")
    student = SimpleNamespace(
        id=uuid.uuid4(),
        email="student1@student.tce.edu",
        name="Student 1",
        role=UserRole.STUDENT,
        register_no="22CS001",
        roll_no=None,
        date_of_birth=None,
        semester=None,
        department=None,
        section=None,
        phone=None,
        designation=None,
        password_hash=pw_hash,
        is_active=True,
    )
    faculty = SimpleNamespace(
        id=uuid.uuid4(),
        email="faculty1@tce.edu",
        name="Faculty 1",
        role=UserRole.FACULTY,
        register_no=None,
        roll_no=None,
        date_of_birth=None,
        semester=None,
        department=None,
        section=None,
        phone=None,
        designation=None,
        password_hash=pw_hash,
        is_active=True,
    )

    for user_obj in (student, faculty):
        db = MagicMock()
        q = MagicMock()
        q.filter.return_value = q
        q.first.return_value = user_obj
        db.query.return_value = q

        app.dependency_overrides[get_db] = lambda d=db: d
        try:
            client = TestClient(app)
            res = client.post(
                "/api/v1/auth/login",
                json={"email": user_obj.email, "password": "testuser"},
            )
            assert res.status_code == 200
            assert res.json()["email"] == user_obj.email
        finally:
            app.dependency_overrides.clear()


def test_login_rejects_mismatched_role_domain():
    pw_hash = hash_password("testuser")
    bad_student = SimpleNamespace(
        id=uuid.uuid4(),
        email="student@tce.edu",
        name="Old Student",
        role=UserRole.STUDENT,
        password_hash=pw_hash,
        is_active=True,
    )
    bad_faculty = SimpleNamespace(
        id=uuid.uuid4(),
        email="faculty@student.tce.edu",
        name="Bad Faculty",
        role=UserRole.FACULTY,
        password_hash=pw_hash,
        is_active=True,
    )

    for user_obj in (bad_student, bad_faculty):
        db = MagicMock()
        q = MagicMock()
        q.filter.return_value = q
        q.first.return_value = user_obj
        db.query.return_value = q

        app.dependency_overrides[get_db] = lambda d=db: d
        try:
            client = TestClient(app)
            res = client.post(
                "/api/v1/auth/login",
                json={"email": user_obj.email, "password": "testuser"},
            )
            assert res.status_code == 403
            assert res.json()["error"]["code"] == "DOMAIN_NOT_ALLOWED"
        finally:
            app.dependency_overrides.clear()


def test_admin_create_user_enforces_role_specific_domain():
    db = MagicMock()
    q = MagicMock()
    q.filter.return_value = q
    q.first.return_value = None
    db.query.return_value = q

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(uuid.uuid4()), "role": "ADMIN"}
    try:
        client = TestClient(app)
        res_bad_student = client.post(
            "/api/v1/admin/users",
            json={"email": "newstudent@tce.edu", "name": "Stu", "role": "STUDENT"},
        )
        assert res_bad_student.status_code == 400

        res_bad_faculty = client.post(
            "/api/v1/admin/users",
            json={"email": "newfac@student.tce.edu", "name": "Fac", "role": "FACULTY"},
        )
        assert res_bad_faculty.status_code == 400
    finally:
        app.dependency_overrides.clear()
