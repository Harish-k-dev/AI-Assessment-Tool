import uuid
from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.db.models import AssignmentStatus, EvalStatus, SubmissionStatus
from app.deps import get_db
from app.main import app
from app.security import current_user


def test_start_evaluation_forbidden_for_other_faculty():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    assignment = SimpleNamespace(
        id=aid,
        subject_id=uuid.uuid4(),
        status=AssignmentStatus.PUBLISHED,
        rubric_version=1,
    )
    db = MagicMock()

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        name = getattr(model, "__name__", str(model))
        if name == "Assignment":
            q.first.return_value = assignment
        else:
            q.first.return_value = None
        return q

    db.query.side_effect = query_side_effect
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.post(f"/api/v1/internal/assignments/{aid}/start-evaluation")
        assert res.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_start_evaluation_runs_queued_and_returns_marks():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    sid = uuid.uuid4()
    sub_id = uuid.uuid4()
    ev_id = uuid.uuid4()
    subj_id = uuid.uuid4()

    assignment = SimpleNamespace(
        id=aid,
        subject_id=subj_id,
        status=AssignmentStatus.PUBLISHED,
        rubric_version=1,
    )
    submission = SimpleNamespace(
        id=sub_id,
        assignment_id=aid,
        student_id=sid,
        group_id=None,
        attempt_no=1,
        is_latest=True,
        status=SubmissionStatus.SUBMITTED,
        submitted_at=datetime.now(timezone.utc),
        is_late=False,
        hours_late=Decimal("0"),
    )
    mark = SimpleNamespace(
        id=uuid.uuid4(),
        submission_id=sub_id,
        student_id=sid,
        raw_total=Decimal("21.00"),
        penalty_percent=Decimal("0.00"),
        final_total=Decimal("21.00"),
    )
    student = SimpleNamespace(id=sid, name="Student One", register_no="22CS001")

    db = MagicMock()
    created_ev = SimpleNamespace(
        id=ev_id,
        submission_id=sub_id,
        status=EvalStatus.QUEUED,
        total_ai_marks=Decimal("21.00"),
    )

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        q.order_by.return_value = q
        name = getattr(model, "__name__", str(model))
        if name == "Assignment":
            q.first.return_value = assignment
        elif name == "FacultySubject":
            q.first.return_value = SimpleNamespace(faculty_id=fid, subject_id=subj_id)
        elif name == "Submission":
            q.all.return_value = [submission]
        elif name == "Evaluation":
            q.first.return_value = None
            q.all.return_value = [created_ev]
        elif name == "Mark":
            q.all.return_value = [mark]
        elif name == "User":
            q.first.return_value = student
        else:
            q.first.return_value = None
            q.all.return_value = []
        return q

    db.query.side_effect = query_side_effect

    def fake_add(obj):
        if getattr(obj, "submission_id", None) == sub_id and getattr(obj, "id", None) is None:
            obj.id = ev_id

    db.add.side_effect = fake_add

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        with patch("app.api.review.run_evaluation", return_value="DONE") as mock_run:
            client = TestClient(app)
            res = client.post(f"/api/v1/internal/assignments/{aid}/start-evaluation")
        assert res.status_code == 200
        body = res.json()
        assert body["completed"] == 1
        assert body["failed"] == 0
        assert len(body["marks"]) == 1
        assert body["marks"][0]["final_total"] == "21.00"
        assert body["marks"][0]["student_name"] == "Student One"
        mock_run.assert_called_once()
    finally:
        app.dependency_overrides.clear()


def test_list_submissions_includes_student_info_and_totals():
    aid = uuid.uuid4()
    fid = uuid.uuid4()
    sid = uuid.uuid4()
    sub_id = uuid.uuid4()
    ev_id = uuid.uuid4()
    subj_id = uuid.uuid4()

    assignment = SimpleNamespace(id=aid, subject_id=subj_id)
    submission = SimpleNamespace(
        id=sub_id,
        assignment_id=aid,
        student_id=sid,
        group_id=None,
        attempt_no=1,
        status=SubmissionStatus.AI_EVALUATED,
        submitted_at=datetime.now(timezone.utc),
        is_late=False,
        hours_late=Decimal("0"),
    )
    ev = SimpleNamespace(id=ev_id, total_ai_marks=Decimal("18.50"))
    mark = SimpleNamespace(final_total=Decimal("18.50"))
    student = SimpleNamespace(id=sid, name="Student Test", register_no="22CS010")

    db = MagicMock()

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        q.order_by.return_value = q
        name = getattr(model, "__name__", str(model))
        if name == "Assignment":
            q.first.return_value = assignment
        elif name == "FacultySubject":
            q.first.return_value = SimpleNamespace(faculty_id=fid, subject_id=subj_id)
        elif name == "Submission":
            q.all.return_value = [submission]
        elif name == "Evaluation":
            q.first.return_value = ev
        elif name == "CriterionScore":
            q.count.return_value = 1
            q.first.return_value = SimpleNamespace(flagged=True)
        elif name == "Mark":
            q.all.return_value = [mark]
        elif name == "User":
            q.first.return_value = student
        else:
            q.first.return_value = None
            q.all.return_value = []
        return q

    db.query.side_effect = query_side_effect
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[current_user] = lambda: {"id": str(fid), "role": "FACULTY"}
    try:
        client = TestClient(app)
        res = client.get(f"/api/v1/assignments/{aid}/submissions")
        assert res.status_code == 200
        items = res.json()
        assert len(items) == 1
        assert items[0]["student_name"] == "Student Test"
        assert items[0]["register_no"] == "22CS010"
        assert items[0]["ai_total"] == "18.50"
        assert items[0]["final_total"] == "18.50"
        assert items[0]["flagged_count"] == 1
    finally:
        app.dependency_overrides.clear()
