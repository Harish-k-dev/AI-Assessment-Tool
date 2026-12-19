import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.db.models import AssignmentStatus
from app.deps import get_db
from app.main import app
from app.security import current_user


def test_delete_assignment_not_found():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    db = MagicMock()
    q = MagicMock()
    q.filter.return_value = q
    q.first.return_value = None
    db.query.return_value = q

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.delete(f"/api/v1/assignments/{aid}")
        assert res.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_delete_assignment_forbidden_for_other_faculty():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    assignment = SimpleNamespace(
        id=aid,
        subject_id=uuid.uuid4(),
        title="Test Assignment",
        status=AssignmentStatus.DRAFT,
    )
    db = MagicMock()

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        name = getattr(model, "__name__", str(model))
        q.first.return_value = assignment if name == "Assignment" else None
        return q

    db.query.side_effect = query_side_effect
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.delete(f"/api/v1/assignments/{aid}")
        assert res.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_delete_assignment_forbidden_for_student():
    aid = uuid.uuid4()
    app.dependency_overrides[current_user] = lambda: {"id": str(uuid.uuid4()), "role": "STUDENT"}
    try:
        client = TestClient(app)
        res = client.delete(f"/api/v1/assignments/{aid}")
        assert res.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_delete_assignment_succeeds_and_writes_audit_log():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    subj_id = uuid.uuid4()
    sub_id = uuid.uuid4()
    ev_id = uuid.uuid4()
    crit_id = uuid.uuid4()

    assignment = SimpleNamespace(
        id=aid,
        subject_id=subj_id,
        title="Assignment To Delete",
        status=AssignmentStatus.PUBLISHED,
    )
    db = MagicMock()
    audit_rows = []
    deleted_models = []

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        name = getattr(model, "__name__", str(model))
        key = getattr(model, "key", None)

        if name == "Assignment":
            q.first.return_value = assignment
        elif name == "FacultySubject":
            q.first.return_value = SimpleNamespace(faculty_id=fid, subject_id=subj_id)
        elif key == "id" and getattr(getattr(model, "class_", None), "__name__", "") == "Submission":
            q.all.return_value = [(sub_id,)]
        elif key == "id" and getattr(getattr(model, "class_", None), "__name__", "") == "Evaluation":
            q.all.return_value = [(ev_id,)]
        elif key == "id" and getattr(getattr(model, "class_", None), "__name__", "") == "RubricCriterion":
            q.all.return_value = [(crit_id,)]
        else:
            q.all.return_value = []

        def delete_fn(**kwargs):
            deleted_models.append(name)
            return 0

        q.delete.side_effect = delete_fn
        return q

    def add_side_effect(obj):
        if getattr(obj, "entity", None) == "assignments":
            audit_rows.append(obj)

    db.query.side_effect = query_side_effect
    db.add.side_effect = add_side_effect

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.delete(f"/api/v1/assignments/{aid}")
        assert res.status_code == 204
        db.delete.assert_called_once_with(assignment)
        assert len(audit_rows) == 1
        assert audit_rows[0].action == "ASSIGNMENT_DELETE"
        assert audit_rows[0].before_json["title"] == "Assignment To Delete"
        assert "Submission" in deleted_models
        assert "RubricCriterion" in deleted_models
    finally:
        app.dependency_overrides.clear()
