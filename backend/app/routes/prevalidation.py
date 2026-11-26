from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import PrevalidationReceipt
from app.routes.procedures import _load_active_procedure_with_version
from app.schemas import (
    ChecklistItemReceiptOut,
    CreatePrevalidationRequest,
    PreUploadOut,
    PrevalidationReceiptOut,
)
from app.services import (
    InteropLookupResult,
    InteropServiceError,
    build_receipt_pdf_bytes,
    compute_integrity_hash,
    evaluate_case_requirements,
    fetch_citizen_interoperability,
    generate_qr_data_url,
    generate_receipt_code,
    validate_and_store_upload,
)

router = APIRouter(prefix="/api/v1", tags=["Checklist, Pre-carga, QR y PDF"])


@router.post(
    "/procedures/{slug}/requirements/{requirement_id}/upload",
    response_model=PreUploadOut,
)
async def upload_requirement_document(
    slug: str,
    requirement_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Valida formato, tamaño máximo y firma binaria de un documento pre-cargado."""
    _, current_version = _load_active_procedure_with_version(db, slug)
    req = next((r for r in current_version.requirements if r.id == requirement_id), None)
    if req is None:
        raise HTTPException(
            status_code=404, detail="Recaudo no pertenece a la versión vigente del trámite"
        )

    # Leemos hasta max_size_mb + 1 byte para evitar abusos de memoria en cargas enormes
    max_read = (req.max_size_mb * 1024 * 1024) + 1
    content = await file.read(max_read)

    try:
        validated = validate_and_store_upload(
            filename=file.filename,
            content=content,
            allowed_formats_csv=req.allowed_formats,
            max_size_mb=req.max_size_mb,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return PreUploadOut(
        requirement_id=req.id,
        original_filename=validated.original_filename,
        extension=validated.extension,
        size_kb=validated.size_kb,
        sha256_short=validated.sha256_short,
    )


@router.post(
    "/procedures/{slug}/prevalidate",
    response_model=PrevalidationReceiptOut,
)
def create_prevalidation_receipt(
    slug: str,
    payload: CreatePrevalidationRequest,
    db: Session = Depends(get_db),
):
    """Genera y almacena un comprobante verificable (QR y PDF) con la ruta de atención."""
    proc, current_version = _load_active_procedure_with_version(db, slug)

    try:
        evaluated = evaluate_case_requirements(current_version, payload.answers)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    interop_result: InteropLookupResult | None = None
    if payload.citizen_id and payload.citizen_id.strip():
        try:
            interop_result = fetch_citizen_interoperability(payload.citizen_id)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except InteropServiceError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    uploaded_by_req = {u.requirement_id: u for u in payload.uploaded_files}
    checked_set = set(payload.checked_requirement_ids)

    items: list[dict] = []
    ready_count = 0

    for ev in evaluated:
        req = ev.requirement
        matched_doc = (
            interop_result.verified_by_code.get(req.interop_doc_code)
            if (interop_result and req.interop_doc_code)
            else None
        )
        uploaded_doc = uploaded_by_req.get(req.id)

        if matched_doc is not None:
            status = "VALIDATED_BY_STATE"
            detail = f"{matched_doc['message']} (Ref: {matched_doc['verification_ref']})"
            ready_count += 1
        elif uploaded_doc is not None:
            status = "PRE_UPLOADED"
            detail = (
                f"Archivo pre-validado: {uploaded_doc.original_filename} "
                f"({uploaded_doc.size_kb} KB | SHA-256: {uploaded_doc.sha256_short})"
            )
            ready_count += 1
        elif req.id in checked_set:
            status = "CHECKED_READY"
            detail = "Marcado como disponible por el ciudadano para presentar en físico."
            ready_count += 1
        else:
            status = "PENDING_AT_COUNTER"
            detail = "Pendiente de reunir antes de acudir a la oficina pública."

        items.append(
            {
                "requirement_id": req.id,
                "name": req.name,
                "status": status,
                "detail": detail,
            }
        )

    citizen_masked = (
        interop_result.citizen_id_masked if interop_result else "NO-IDENTIFICADO"
    )
    receipt_code = generate_receipt_code()
    integrity_hash = compute_integrity_hash(
        receipt_code=receipt_code,
        procedure_slug=proc.slug,
        version_number=current_version.version_number,
        citizen_masked=citizen_masked,
    )
    verification_url = f"http://localhost:5173/?verify={receipt_code}"

    summary_payload = {
        "receipt_code": receipt_code,
        "procedure_slug": proc.slug,
        "procedure_title": proc.title,
        "institution_code": proc.institution.code,
        "institution_name": proc.institution.name,
        "version_number": current_version.version_number,
        "citizen_doc_masked": citizen_masked,
        "attention_channel": proc.attention_channel,
        "offices_info": proc.offices_info,
        "estimated_time": proc.estimated_time,
        "cost_text": proc.cost_text,
        "ready_count": ready_count,
        "total_applicable": len(items),
        "integrity_hash": integrity_hash,
        "verification_url": verification_url,
        "items": items,
    }

    receipt = PrevalidationReceipt(
        receipt_code=receipt_code,
        procedure_id=proc.id,
        version_id=current_version.id,
        citizen_doc_masked=citizen_masked,
        summary_json=summary_payload,
    )
    db.add(receipt)
    db.commit()
    db.refresh(receipt)

    return _build_receipt_response(receipt)


def _build_receipt_response(receipt: PrevalidationReceipt) -> PrevalidationReceiptOut:
    data = receipt.summary_json
    return PrevalidationReceiptOut(
        receipt_code=receipt.receipt_code,
        procedure_slug=data["procedure_slug"],
        procedure_title=data["procedure_title"],
        institution_code=data["institution_code"],
        institution_name=data["institution_name"],
        version_number=data["version_number"],
        citizen_doc_masked=receipt.citizen_doc_masked,
        attention_channel=data["attention_channel"],
        offices_info=data["offices_info"],
        estimated_time=data["estimated_time"],
        cost_text=data["cost_text"],
        ready_count=data["ready_count"],
        total_applicable=data["total_applicable"],
        integrity_hash=data["integrity_hash"],
        created_at=receipt.created_at,
        qr_data_url=generate_qr_data_url(data["verification_url"]),
        verification_url=data["verification_url"],
        pdf_download_path=f"/api/v1/receipts/{receipt.receipt_code}/pdf",
        items=[ChecklistItemReceiptOut(**item) for item in data["items"]],
    )


@router.get("/receipts/{receipt_code}", response_model=PrevalidationReceiptOut)
def get_receipt_verification(receipt_code: str, db: Session = Depends(get_db)):
    """Permite verificar en taquilla la validez e integridad de un comprobante por su código."""
    clean_code = receipt_code.strip().upper()
    receipt = db.scalar(
        select(PrevalidationReceipt).where(
            PrevalidationReceipt.receipt_code == clean_code
        )
    )
    if receipt is None:
        raise HTTPException(
            status_code=404, detail="Comprobante de pre-validación no encontrado"
        )
    return _build_receipt_response(receipt)


@router.get("/receipts/{receipt_code}/pdf")
def download_receipt_pdf(receipt_code: str, db: Session = Depends(get_db)):
    """Genera y descarga el resumen oficial en PDF listo para presentar en taquilla."""
    clean_code = receipt_code.strip().upper()
    receipt = db.scalar(
        select(PrevalidationReceipt).where(
            PrevalidationReceipt.receipt_code == clean_code
        )
    )
    if receipt is None:
        raise HTTPException(
            status_code=404, detail="Comprobante de pre-validación no encontrado"
        )

    pdf_bytes = build_receipt_pdf_bytes(receipt.summary_json)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="comprobante-{clean_code}.pdf"'
        },
    )
