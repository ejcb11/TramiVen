from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class PreUploadOut(BaseModel):
    """Respuesta tras validar formato, peso y firma binaria de un documento pre-cargado."""

    requirement_id: int
    original_filename: str
    extension: str
    size_kb: float
    sha256_short: str


class UploadedDocRefIn(BaseModel):
    """Referencia de un documento previamente pre-cargado para incluir en el comprobante."""

    requirement_id: int
    original_filename: str
    size_kb: float
    sha256_short: str


class CreatePrevalidationRequest(BaseModel):
    """Solicitud para emitir un comprobante verificable (QR + PDF) de ruta de atención."""

    answers: dict[str, str]
    citizen_id: Optional[str] = None
    checked_requirement_ids: list[int] = Field(default_factory=list)
    uploaded_files: list[UploadedDocRefIn] = Field(default_factory=list)


class ChecklistItemReceiptOut(BaseModel):
    """Estado consolidado de cada recaudo dentro del comprobante."""

    requirement_id: int
    name: str
    status: str
    detail: str


class PrevalidationReceiptOut(BaseModel):
    """Comprobante verificable con QR, firma de integridad y enlace a resumen PDF."""

    receipt_code: str
    procedure_slug: str
    procedure_title: str
    institution_code: str
    institution_name: str
    version_number: int
    citizen_doc_masked: str
    attention_channel: str
    offices_info: str
    estimated_time: str
    cost_text: str
    ready_count: int
    total_applicable: int
    integrity_hash: str
    created_at: datetime
    qr_data_url: str
    verification_url: str
    pdf_download_path: str
    items: list[ChecklistItemReceiptOut]
