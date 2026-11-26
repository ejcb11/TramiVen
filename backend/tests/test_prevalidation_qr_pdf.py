from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
import app.routes.prevalidation as prevalidation_route
from seeds.seed_data import seed_database


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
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

    def isolated_upload(filename, content, allowed_formats_csv, max_size_mb):
        return prevalidation_route.validate_and_store_upload.__wrapped__(  # type: ignore[attr-defined]
            filename, content, allowed_formats_csv, max_size_mb, tmp_path
        ) if hasattr(prevalidation_route.validate_and_store_upload, "__wrapped__") else _store_tmp(
            filename, content, allowed_formats_csv, max_size_mb, tmp_path
        )

    from app.services.upload_validator import validate_and_store_upload as real_validator

    def _store_tmp(filename, content, allowed_formats_csv, max_size_mb, storage):
        return real_validator(
            filename=filename,
            content=content,
            allowed_formats_csv=allowed_formats_csv,
            max_size_mb=max_size_mb,
            storage_dir=storage,
        )

    monkeypatch.setattr(prevalidation_route, "validate_and_store_upload", isolated_upload)

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def _get_first_unvalidated_req_id(client: TestClient) -> int:
    eval_res = client.post(
        "/api/v1/procedures/seniat-rif-persona-natural/evaluate",
        json={
            "citizen_id": "V-18452910",
            "answers": {
                "rif_action": "inscripcion",
                "activity_type": "dependiente",
                "has_dependents": "no",
            },
        },
    )
    assert eval_res.status_code == 200
    unvalidated = [
        r for r in eval_res.json()["requirements"] if not r["validated_by_state"]
    ]
    assert unvalidated
    return unvalidated[0]["id"]


def test_file_upload_accepts_valid_pdf_and_rejects_spoofed_or_oversized_files(
    client: TestClient,
):
    req_id = _get_first_unvalidated_req_id(client)
    upload_url = (
        f"/api/v1/procedures/seniat-rif-persona-natural/requirements/{req_id}/upload"
    )

    valid_pdf = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
    ok_res = client.post(
        upload_url,
        files={"file": ("constancia_residencia.pdf", BytesIO(valid_pdf), "application/pdf")},
    )
    assert ok_res.status_code == 200
    ok_body = ok_res.json()
    assert ok_body["extension"] == "pdf"
    assert len(ok_body["sha256_short"]) == 12

    # Extensión permitida (.pdf) pero contenido binario falso (.exe disfrazado)
    spoof_res = client.post(
        upload_url,
        files={"file": ("falso.pdf", BytesIO(b"MZ-executable-content"), "application/pdf")},
    )
    assert spoof_res.status_code == 400
    assert "Integridad rechazada" in spoof_res.json()["detail"]

    # Extensión no permitida (.exe)
    ext_res = client.post(
        upload_url,
        files={"file": ("script.exe", BytesIO(b"MZ1234"), "application/octet-stream")},
    )
    assert ext_res.status_code == 400

    # Archivo demasiado pesado (> 5 MB)
    huge_pdf = b"%PDF-1.4\n" + (b"0" * (5 * 1024 * 1024 + 100))
    size_res = client.post(
        upload_url,
        files={"file": ("pesado.pdf", BytesIO(huge_pdf), "application/pdf")},
    )
    assert size_res.status_code == 400
    assert "excede el peso máximo" in size_res.json()["detail"]


def test_create_prevalidation_receipt_qr_verification_and_pdf_download(
    client: TestClient,
):
    req_id = _get_first_unvalidated_req_id(client)

    create_res = client.post(
        "/api/v1/procedures/seniat-rif-persona-natural/prevalidate",
        json={
            "citizen_id": "V-18452910",
            "answers": {
                "rif_action": "inscripcion",
                "activity_type": "dependiente",
                "has_dependents": "si",
            },
            "checked_requirement_ids": [req_id],
            "uploaded_files": [
                {
                    "requirement_id": req_id,
                    "original_filename": "planilla_seniat.pdf",
                    "size_kb": 42.5,
                    "sha256_short": "A1B2C3D4E5F6",
                }
            ],
        },
    )
    assert create_res.status_code == 200
    receipt = create_res.json()
    code = receipt["receipt_code"]
    assert code.startswith("TRM-2026-")
    assert receipt["qr_data_url"].startswith("data:image/png;base64,")
    assert receipt["ready_count"] == 3
    assert receipt["total_applicable"] == 4

    # Verificar el comprobante como lo haría el funcionario en taquilla
    verify_res = client.get(f"/api/v1/receipts/{code}")
    assert verify_res.status_code == 200
    assert verify_res.json()["integrity_hash"] == receipt["integrity_hash"]

    # Descargar PDF oficial
    pdf_res = client.get(f"/api/v1/receipts/{code}/pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-")
