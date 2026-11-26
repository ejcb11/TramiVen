from datetime import datetime, timezone
import re
from typing import Any


CITIZEN_REGISTRY: dict[str, dict[str, Any]] = {
    "V-18452910": {
        "full_name": "María Fernanda Rodríguez",
        "photo_url": "/citizens/v-18452910.svg",
        "documents": [
            {
                "doc_code": "SAIME_CEDULA_VIGENTE",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-ID-2026-8841",
                "message": "Identidad verificada vía Servicio de Identificación SAIME — No requiere consignar copia física.",
            },
            {
                "doc_code": "SAIME_CEDULA_PREVIA",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-HIST-18452910",
                "message": "Historial de cedulación validado en bóveda SAIME — Exonerado de copia de cédula anterior.",
            },
            {
                "doc_code": "SENIAT_RIF_VIGENTE",
                "issuing_entity": "SENIAT",
                "verification_ref": "SENIAT-RIF-99204",
                "message": "RIF V-18452910-4 activo y solvente vía SENIAT — No requiere consignar comprobante impreso.",
            },
            {
                "doc_code": "REG_CIVIL_ACTA_NAC",
                "issuing_entity": "Registro Civil / CNE",
                "verification_ref": "RC-ACTA-44120",
                "message": "Acta de nacimiento digitalizada y validada en Registro Civil — No requiere copia certificada física.",
            },
        ],
    },
    "V-24891023": {
        "full_name": "Carlos Eduardo Pérez",
        "photo_url": "/citizens/v-24891023.svg",
        "documents": [
            {
                "doc_code": "SAIME_CEDULA_VIGENTE",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-ID-2026-3319",
                "message": "Identidad verificada vía Servicio de Identificación SAIME — No requiere consignar copia física.",
            },
            {
                "doc_code": "INTT_CERT_MEDICO_VIAL",
                "issuing_entity": "MPPS / Colegio Médico - INTT",
                "verification_ref": "CMED-VIAL-77510",
                "message": "Certificado médico vial vigente validado electrónicamente — Exonerado de soporte físico.",
            },
            {
                "doc_code": "INTT_LICENCIA_PREVIA",
                "issuing_entity": "INTT",
                "verification_ref": "INTT-LIC3-24891023",
                "message": "Registro de licencia previa de 3° grado confirmado en base nacional INTT.",
            },
        ],
    },
    "V-12304881": {
        "full_name": "Ana Gabriela Gómez",
        "photo_url": "/citizens/v-12304881.svg",
        "documents": [
            {
                "doc_code": "SAIME_CEDULA_VIGENTE",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-ID-2026-1094",
                "message": "Identidad verificada vía Servicio de Identificación SAIME — No requiere consignar copia física.",
            },
            {
                "doc_code": "SENIAT_RIF_VIGENTE",
                "issuing_entity": "SENIAT",
                "verification_ref": "SENIAT-RIF-55102",
                "message": "RIF V-12304881-8 vigente validado vía SENIAT — No requiere consignar copia física.",
            },
            {
                "doc_code": "SAREN_TITULO_UNIV",
                "issuing_entity": "SAREN",
                "verification_ref": "SAREN-PROT-2021-883",
                "message": "Título universitario protocolizado verificado en Registro Público SAREN.",
            },
            {
                "doc_code": "MPPEU_CERT_TITULO",
                "issuing_entity": "MPPEU",
                "verification_ref": "MPPEU-FIRMA-6602",
                "message": "Certificación electrónica de firmas de autoridades universitarias validada vía MPPEU.",
            },
        ],
    },
    "V-29550114": {
        "full_name": "Luis Alejandro Rivas",
        "photo_url": "/citizens/v-24891023.svg",
        "documents": [
            {
                "doc_code": "SAIME_CEDULA_VIGENTE",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-ID-2026-9042",
                "message": "Identidad verificada vía Servicio de Identificación SAIME — No requiere consignar copia física.",
            },
            {
                "doc_code": "SAIME_PASAPORTE_PREVIO",
                "issuing_entity": "SAIME",
                "verification_ref": "SAIME-PASS-71029",
                "message": "Libreta biométrica previa verificada en sistema SAIME apta para trámite.",
            },
            {
                "doc_code": "REG_CIVIL_ACTA_NAC",
                "issuing_entity": "Registro Civil / CNE",
                "verification_ref": "RC-ACTA-90811",
                "message": "Acta de nacimiento validada electrónicamente en Registro Civil.",
            },
        ],
    },
}


def normalize_citizen_id(raw_id: str) -> str:
    """Normaliza un identificador ciudadano al formato estándar V-12345678."""
    cleaned = raw_id.strip().upper().replace(".", "").replace(" ", "")
    if re.fullmatch(r"[VEJPG]-\d{5,10}", cleaned):
        return cleaned
    if re.fullmatch(r"\d{5,10}", cleaned):
        return f"V-{cleaned}"
    if re.fullmatch(r"[VEJPG]\d{5,10}", cleaned):
        return f"{cleaned[0]}-{cleaned[1:]}"
    raise ValueError(
        "Formato de identificador ciudadano inválido. Use ej. V-18452910."
    )


def mask_citizen_id(normalized_id: str) -> str:
    """Enmascara parcialmente el documento ciudadano por privacidad (ej. V-18***910)."""
    prefix, digits = normalized_id.split("-", 1)
    if len(digits) <= 5:
        return f"{prefix}-***{digits[-2:]}"
    return f"{prefix}-{digits[:2]}***{digits[-3:]}"


def lookup_citizen_documents(raw_id: str) -> dict[str, Any]:
    """Consulta el expediente interoperable simulado de un ciudadano."""
    normalized = normalize_citizen_id(raw_id)
    record = CITIZEN_REGISTRY.get(normalized)

    if record is not None:
        full_name = record["full_name"]
        photo_url = record.get("photo_url", "/citizens/default.svg")
        docs = record["documents"]
    elif normalized.endswith("00000"):
        full_name = "Ciudadano Sin Registros Digitalizados"
        photo_url = "/citizens/default.svg"
        docs = []
    else:
        full_name = "Ciudadano Venezolano Verificado"
        photo_url = "/citizens/default.svg"
        docs = [
            {
                "doc_code": "SAIME_CEDULA_VIGENTE",
                "issuing_entity": "SAIME",
                "verification_ref": f"SAIME-AUTO-{normalized[-4:]}",
                "message": "Identidad básica verificada vía Servicio de Identificación SAIME — No requiere consignar copia física.",
            }
        ]

    return {
        "citizen_id": normalized,
        "citizen_id_masked": mask_citizen_id(normalized),
        "full_name": full_name,
        "photo_url": photo_url,
        "consulted_at": datetime.now(timezone.utc).isoformat(),
        "verified_documents": [
            {
                "doc_code": d["doc_code"],
                "issuing_entity": d["issuing_entity"],
                "status": "VALIDATED",
                "verification_ref": d["verification_ref"],
                "message": d["message"],
            }
            for d in docs
        ],
    }
