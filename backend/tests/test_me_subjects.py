import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.deps import get_db
from app.main import app
from app.security import current_user


def _mock_db_with_subjects(student_subjects, faculty_subjects):
    db = MagicMock()

    def query_side_effect(model, *extra):
        q = MagicMock()
        join_arg = None

        def join_fn(target, *args, **kwargs):
            nonlocal join_arg
            join_arg = getattr(target, "__name__", str(target))
            return q

        q.join.side_effect = join_fn
        q.filter.return_value = q
        q.order_by.return_value = q

        def all_fn():
            if join_arg == "FacultySubject":
                return faculty_subjects
            if join_arg == "Enrollment":
                return student_subjects
            return []

        q.all.side_effect = all_fn
        return q

    db.query.side_effect = query_side_effect
    return db


def test_me_subjects_returns_faculty_subjects():
    subj = SimpleNamespace(
        id=uuid.uuid4(),
        code="22CS410",
        name="Design and Analysis of Algorithms",
        department="CSE",
    )
    db = _mock_db_with_subjects(student_subjects=[], faculty_subjects=[subj])

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(uuid.uuid4()), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.get("/api/v1/me/subjects")
        assert res.status_code == 200
        data = res.json()
        assert len(data) == 1
        assert data[0]["code"] == "22CS410"
    finally:
        app.dependency_overrides.clear()


def test_me_subjects_returns_student_enrollments():
    subj = SimpleNamespace(
        id=uuid.uuid4(),
        code="22CS420",
        name="Operating Systems",
        department="CSE",
    )
    db = _mock_db_with_subjects(student_subjects=[subj], faculty_subjects=[])

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(uuid.uuid4()), "role": "STUDENT"}
    try:
        client = TestClient(app)
        res = client.get("/api/v1/me/subjects")
        assert res.status_code == 200
        data = res.json()
        assert len(data) == 1
        assert data[0]["code"] == "22CS420"
    finally:
        app.dependency_overrides.clear()


def test_me_subjects_rejects_admin():
    db = _mock_db_with_subjects(student_subjects=[], faculty_subjects=[])

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(uuid.uuid4()), "role": "ADMIN"}
    try:
        client = TestClient(app)
        res = client.get("/api/v1/me/subjects")
        assert res.status_code == 403
    finally:
        app.dependency_overrides.clear()
