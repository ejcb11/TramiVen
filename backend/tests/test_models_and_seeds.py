from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import Institution, OfficialUser, Procedure, ProcedureVersion
from seeds.seed_data import seed_database


def _make_memory_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    return sessionmaker(bind=engine)()


def test_seed_populates_minimum_hackathon_catalog_idempotently():
    db = _make_memory_session()
    try:
        first_run = seed_database(db)
        assert first_run["institutions_created"] == 4
        assert first_run["procedures_created"] == 5
        assert first_run["users_created"] == 3

        second_run = seed_database(db)
        assert second_run["institutions_created"] == 0
        assert second_run["procedures_created"] == 0
        assert second_run["users_created"] == 0

        institutions = db.scalars(select(Institution)).all()
        procedures = db.scalars(select(Procedure)).all()
        users = db.scalars(select(OfficialUser)).all()
        assert len(institutions) >= 3
        assert len(procedures) >= 5
        assert len(users) == 3

        for proc in procedures:
            current_versions = [v for v in proc.versions if v.is_current]
            assert len(current_versions) == 1
            version: ProcedureVersion = current_versions[0]
            assert 2 <= len(version.questions) <= 4
            assert len(version.requirements) >= 4
    finally:
        db.close()
