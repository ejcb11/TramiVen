import importlib.util
from pathlib import Path
import sys

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app as backend_app
from app.services.interop_client import fetch_citizen_interoperability
from seeds.seed_data import seed_database

_INTEROP_DIR = Path(__file__).resolve().parents[2] / "interop"
if str(_INTEROP_DIR) not in sys.path:
    sys.path.append(str(_INTEROP_DIR))

_spec = importlib.util.spec_from_file_location("interop_service", _INTEROP_DIR / "app.py")
assert _spec and _spec.loader
_interop_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_interop_mod)
interop_app = _interop_mod.app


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

    backend_app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(backend_app)
    finally:
        backend_app.dependency_overrides.clear()


def test_interop_microservice_returns_verified_documents_and_masks_id():
    interop_client = TestClient(interop_app)
    res = interop_client.get("/api/v1/citizens/18452910/verified-documents")
    assert res.status_code == 200
    body = res.json()
    assert body["citizen_id"] == "V-18452910"
    assert body["citizen_id_masked"] == "V-18***910"
    assert body["photo_url"] == "/citizens/v-18452910.svg"
    codes = {d["doc_code"] for d in body["verified_documents"]}
    assert {"SAIME_CEDULA_VIGENTE", "SENIAT_RIF_VIGENTE", "REG_CIVIL_ACTA_NAC"}.issubset(
        codes
    )

    bad_res = interop_client.get("/api/v1/citizens/abc/verified-documents")
    assert bad_res.status_code == 400


def test_interop_http_client_queries_remote_rest_service():
    transport = httpx.MockTransport(
        lambda request: httpx.Response(
            200,
            json={
                "citizen_id": "V-24891023",
                "citizen_id_masked": "V-24***023",
                "full_name": "Carlos Eduardo Pérez",
                "verified_documents": [
                    {
                        "doc_code": "INTT_CERT_MEDICO_VIAL",
                        "issuing_entity": "MPPS / INTT",
                        "verification_ref": "CMED-01",
                        "message": "Certificado validado",
                    }
                ],
            },
        )
    )
    with httpx.Client(transport=transport) as mocked_http:
        result = fetch_citizen_interoperability("V-24891023", http_client=mocked_http)
    assert result.source == "interop-rest-api"
    assert "INTT_CERT_MEDICO_VIAL" in result.verified_by_code


def test_evaluate_marks_state_verified_requirements_and_reduces_citizen_burden(
    client: TestClient,
):
    res = client.post(
        "/api/v1/procedures/seniat-rif-persona-natural/evaluate",
        json={
            "citizen_id": "V-18452910",
            "answers": {
                "rif_action": "inscripcion",
                "activity_type": "dependiente",
                "has_dependents": "si",
            },
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["interop_consulted"] is True
    assert data["citizen_id_masked"] == "V-18***910"
    # Aplican 4 recaudos, pero Cédula SAIME y Acta Registro Civil ya están validados por el Estado
    assert data["applicable_count"] == 4
    assert data["validated_by_state_count"] == 2
    assert data["citizen_must_provide_count"] == 2

    validated_names = {
        r["name"] for r in data["requirements"] if r["validated_by_state"]
    }
    assert "Cédula de identidad vigente" in validated_names
    assert "Actas civiles de cargas familiares" in validated_names


def test_interop_rejects_path_traversal_and_accepts_dotted_cedula(client: TestClient):
    traversal_res = client.post(
        "/api/v1/procedures/seniat-rif-persona-natural/evaluate",
        json={
            "citizen_id": "../../health",
            "answers": {
                "rif_action": "inscripcion",
                "activity_type": "dependiente",
                "has_dependents": "no",
            },
        },
    )
    assert traversal_res.status_code == 400

    dotted_res = client.get("/api/v1/interop/citizens/V-18.452.910")
    assert dotted_res.status_code == 200
    assert dotted_res.json()["citizen_id"] == "V-18452910"
    assert dotted_res.json()["citizen_id_masked"] == "V-18***910"
