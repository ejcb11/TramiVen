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


def _login(client: TestClient, username: str, password: str) -> str:
    res = client.post(
        "/api/v1/backoffice/login",
        json={"username": username, "password": password},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def test_backoffice_requires_jwt_and_rejects_bad_credentials(client: TestClient):
    unauth = client.get("/api/v1/backoffice/procedures")
    assert unauth.status_code == 401

    bad_login = client.post(
        "/api/v1/backoffice/login",
        json={"username": "admin_saime", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401


def test_rbac_restricts_official_to_own_institution_and_versions_cleanly(
    client: TestClient,
):
    saime_token = _login(client, "admin_saime", "saime2026")
    headers = {"Authorization": f"Bearer {saime_token}"}

    # Solo ve los 2 trámites de SAIME
    list_res = client.get("/api/v1/backoffice/procedures", headers=headers)
    assert list_res.status_code == 200
    assert {p["institution_code"] for p in list_res.json()} == {"SAIME"}

    # No puede acceder ni editar un trámite de SENIAT (403 Forbidden)
    forbidden = client.get(
        "/api/v1/backoffice/procedures/seniat-rif-persona-natural", headers=headers
    )
    assert forbidden.status_code == 403

    # Obtiene detalle actual de Cédula SAIME (v1) y publica una nueva versión (v2)
    detail = client.get(
        "/api/v1/backoffice/procedures/saime-cedula-identidad", headers=headers
    ).json()
    assert detail["current_version_number"] == 1

    updated_reqs = detail["requirements"] + [
        {
            "name": "Comprobante electrónico de actualización de dirección",
            "description": "Nuevo recaudo incorporado en versión v2.",
            "interop_doc_code": None,
            "condition_key": None,
            "condition_value": None,
            "is_mandatory": True,
            "allowed_formats": "pdf,jpg,png",
            "max_size_mb": 5,
        }
    ]

    v2_res = client.put(
        "/api/v1/backoffice/procedures/saime-cedula-identidad/versions",
        headers=headers,
        json={
            "title": detail["title"],
            "category": detail["category"],
            "summary": detail["summary"],
            "estimated_time": "24 a 72 horas hábiles",
            "cost_text": detail["cost_text"],
            "validity_period": detail["validity_period"],
            "attention_channel": detail["attention_channel"],
            "offices_info": detail["offices_info"],
            "is_active": True,
            "change_notes": "Incorporación de comprobante de dirección según circular 2026",
            "questions": detail["questions"],
            "requirements": updated_reqs,
        },
    )
    assert v2_res.status_code == 200
    v2_body = v2_res.json()
    assert v2_body["current_version_number"] == 2
    assert len(v2_body["versions_history"]) == 2

    # El portal ciudadano refleja inmediatamente la versión v2
    public_detail = client.get("/api/v1/procedures/saime-cedula-identidad").json()
    assert public_detail["current_version_number"] == 2
    assert public_detail["estimated_time"] == "24 a 72 horas hábiles"


def test_superadmin_can_create_new_procedure_and_publish_v1(client: TestClient):
    admin_token = _login(client, "superadmin", "admin2026")
    headers = {"Authorization": f"Bearer {admin_token}"}

    create_res = client.post(
        "/api/v1/backoffice/procedures",
        headers=headers,
        json={
            "institution_code": "INTT",
            "title": "Matriculación y Placas de Vehículo Particular",
            "category": "Transporte",
            "summary": "Asignación inicial de placas identificadoras para vehículos.",
            "estimated_time": "5 días hábiles",
            "cost_text": "Arancel según cilindraje",
            "validity_period": "Permanente",
            "attention_channel": "Presencial previa cita",
            "offices_info": "Sedes regionales INTT con revisión física.",
            "change_notes": "Creación inicial del trámite",
            "questions": [
                {
                    "question_key": "vehicle_origin",
                    "prompt": "¿Origen del vehículo?",
                    "options": [
                        {"value": "nacional", "label": "Ensamblado nacional"},
                        {"value": "importado", "label": "Importado"},
                    ],
                },
                {
                    "question_key": "owner_type",
                    "prompt": "¿Quién tramita?",
                    "options": [
                        {"value": "propietario", "label": "Propietario directo"},
                        {"value": "apoderado", "label": "Apoderado"},
                    ],
                },
            ],
            "requirements": [
                {
                    "name": "Cédula de identidad vigente",
                    "description": "Identificación del propietario.",
                    "interop_doc_code": "SAIME_CEDULA_VIGENTE",
                    "condition_key": None,
                    "condition_value": None,
                    "is_mandatory": True,
                    "allowed_formats": "pdf,jpg,png",
                    "max_size_mb": 5,
                },
                {
                    "name": "Planilla única de liquidación aduanera SENIAT",
                    "description": "Exigida únicamente para vehículos importados.",
                    "interop_doc_code": None,
                    "condition_key": "vehicle_origin",
                    "condition_value": "importado",
                    "is_mandatory": True,
                    "allowed_formats": "pdf",
                    "max_size_mb": 5,
                },
            ],
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["current_version_number"] == 1

    # Ahora el catálogo público tiene 6 trámites
    all_public = client.get("/api/v1/procedures").json()
    assert len(all_public) == 6
