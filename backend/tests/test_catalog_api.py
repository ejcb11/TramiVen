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


def test_catalog_meta_returns_institutions_and_categories(client: TestClient):
    res = client.get("/api/v1/catalog/meta")
    assert res.status_code == 200
    data = res.json()
    codes = {inst["code"] for inst in data["institutions"]}
    assert {"SAIME", "SENIAT", "SAREN", "INTT"}.issubset(codes)
    assert len(data["categories"]) >= 4


def test_search_procedures_by_keyword_institution_and_category(client: TestClient):
    all_res = client.get("/api/v1/procedures")
    assert all_res.status_code == 200
    assert len(all_res.json()) == 5

    kw_res = client.get("/api/v1/procedures", params={"q": "pasaporte"})
    assert kw_res.status_code == 200
    assert [p["slug"] for p in kw_res.json()] == ["saime-pasaporte-ordinario"]

    inst_res = client.get("/api/v1/procedures", params={"institution": "SAIME"})
    assert inst_res.status_code == 200
    assert len(inst_res.json()) == 2

    cat_res = client.get("/api/v1/procedures", params={"category": "Tributario"})
    assert cat_res.status_code == 200
    assert [p["slug"] for p in cat_res.json()] == ["seniat-rif-persona-natural"]


def test_procedure_detail_returns_standardized_sheet_and_404(client: TestClient):
    res = client.get("/api/v1/procedures/saren-registro-titulo-universitario")
    assert res.status_code == 200
    detail = res.json()
    assert detail["institution"]["code"] == "SAREN"
    assert detail["current_version_number"] == 1
    assert detail["offices_info"]
    assert detail["estimated_time"]
    assert detail["cost_text"]
    assert detail["validity_period"]
    assert detail["attention_channel"]

    not_found = client.get("/api/v1/procedures/no-existe")
    assert not_found.status_code == 404
