import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from seeds.seed_data import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_procedure_detail_includes_dynamic_questions(client: TestClient):
    res = client.get("/api/v1/procedures/saime-cedula-identidad")
    assert res.status_code == 200
    questions = res.json()["questions"]
    assert 2 <= len(questions) <= 4
    assert [q["question_key"] for q in questions] == [
        "request_type",
        "age_group",
        "nationality_origin",
    ]


def test_evaluate_filters_requirements_for_adult_renewal_vs_minor_first_time(
    client: TestClient,
):
    adult_renewal = client.post(
        "/api/v1/procedures/saime-cedula-identidad/evaluate",
        json={
            "answers": {
                "request_type": "renovacion",
                "age_group": "mayor",
                "nationality_origin": "nacimiento",
            }
        },
    )
    assert adult_renewal.status_code == 200
    adult_data = adult_renewal.json()
    assert adult_data["total_catalog_requirements"] == 5
    assert adult_data["applicable_count"] == 2
    adult_names = [r["name"] for r in adult_data["requirements"]]
    assert "Planilla de cita programada SAIME" in adult_names
    assert "Copia de cédula anterior o denuncia de extravío" in adult_names
    assert "Partida de nacimiento certificada" not in adult_names

    minor_naturalized = client.post(
        "/api/v1/procedures/saime-cedula-identidad/evaluate",
        json={
            "answers": {
                "request_type": "primera_vez",
                "age_group": "menor",
                "nationality_origin": "naturalizado",
            }
        },
    )
    assert minor_naturalized.status_code == 200
    minor_data = minor_naturalized.json()
    assert minor_data["applicable_count"] == 4
    minor_names = [r["name"] for r in minor_data["requirements"]]
    assert "Partida de nacimiento certificada" in minor_names
    assert "Presencia y autorización del representante legal" in minor_names
    assert "Gaceta Oficial o certificado de naturalización" in minor_names
    assert "Copia de cédula anterior o denuncia de extravío" not in minor_names


def test_evaluate_rejects_missing_or_invalid_answers(client: TestClient):
    missing_res = client.post(
        "/api/v1/procedures/saime-cedula-identidad/evaluate",
        json={"answers": {"request_type": "renovacion"}},
    )
    assert missing_res.status_code == 400

    invalid_res = client.post(
        "/api/v1/procedures/saime-cedula-identidad/evaluate",
        json={
            "answers": {
                "request_type": "opcion_inventada",
                "age_group": "mayor",
                "nationality_origin": "nacimiento",
            }
        },
    )
    assert invalid_res.status_code == 400
