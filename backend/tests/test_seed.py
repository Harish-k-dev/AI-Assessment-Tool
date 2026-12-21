import uuid

from app.db.models import Assignment, Subject, User, UserRole
from app.security import verify_password
from app.seed import seed


class EmptyQuery:
    def filter(self, *args, **kwargs):
        return self

    def filter_by(self, **kwargs):
        return self

    def first(self):
        return None


class EmptyDatabase:
    def __init__(self):
        self.rows = []

    def query(self, model):
        return EmptyQuery()

    def add(self, row):
        self.rows.append(row)

    def add_all(self, rows):
        self.rows.extend(rows)

    def flush(self):
        for row in self.rows:
            if isinstance(row, (Assignment, Subject, User)) and row.id is None:
                row.id = uuid.uuid4()

    def commit(self):
        pass

    def rollback(self):
        pass

    def close(self):
        pass


def test_seed_creates_only_the_three_requested_users_with_testuser_password(monkeypatch):
    database = EmptyDatabase()
    monkeypatch.setattr("app.seed.SessionLocal", lambda: database)
    monkeypatch.delenv("SEED_DEFAULT_PASSWORD", raising=False)

    seed()

    users = [row for row in database.rows if isinstance(row, User)]
    assert {user.email: user.role for user in users} == {
        "admin@tce.edu": UserRole.ADMIN,
        "faculty@tce.edu": UserRole.FACULTY,
        "student@student.tce.edu": UserRole.STUDENT,
    }
    assert len(users) == 3
    assert all(verify_password("testuser", user.password_hash) for user in users)
