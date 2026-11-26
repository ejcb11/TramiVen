from dataclasses import dataclass
from pathlib import Path
import re
import sys
from typing import Any
from urllib.parse import quote

import httpx

from app.config import settings

_ALLOWED_RAW_ID_RE = re.compile(r"^[VEJPGvejpg]?-?[\d.\s]{5,14}$")


class InteropServiceError(RuntimeError):
    """Error cuando el servicio externo de interoperabilidad no está disponible."""


@dataclass
class InteropLookupResult:
    """Resultado estandarizado de consultar el bus de interoperabilidad estatal."""

    citizen_id: str
    citizen_id_masked: str
    full_name: str
    photo_url: str | None
    source: str
    verified_by_code: dict[str, dict[str, Any]]


def sanitize_and_normalize_id(raw_id: str) -> str:
    """Valida estrictamente la entrada para prevenir inyección de rutas (SSRF/Path Traversal)."""
    candidate = raw_id.strip()
    if not candidate or not _ALLOWED_RAW_ID_RE.fullmatch(candidate):
        raise ValueError(
            "Formato de identificador ciudadano inválido. Use ej. V-18452910."
        )
    compact = candidate.upper().replace(".", "").replace(" ", "")
    if re.fullmatch(r"[VEJPG]-\d{5,10}", compact):
        return compact
    if re.fullmatch(r"\d{5,10}", compact):
        return f"V-{compact}"
    if re.fullmatch(r"[VEJPG]\d{5,10}", compact):
        return f"{compact[0]}-{compact[1:]}"
    raise ValueError(
        "Formato de identificador ciudadano inválido. Use ej. V-18452910."
    )


def _local_simulator_fallback(normalized_id: str) -> dict[str, Any]:
    """Respaldo local cuando el desarrollador no ha levantado el puerto :8001."""
    interop_dir = Path(__file__).resolve().parents[3] / "interop"
    if interop_dir.exists() and str(interop_dir) not in sys.path:
        sys.path.append(str(interop_dir))
    try:
        from data import lookup_citizen_documents  # type: ignore
    except ImportError as exc:
        raise InteropServiceError(
            "El servicio de interoperabilidad estatal no se encuentra disponible."
        ) from exc
    return lookup_citizen_documents(normalized_id)


def fetch_citizen_interoperability(
    citizen_id: str,
    http_client: httpx.Client | None = None,
) -> InteropLookupResult:
    """Consulta la API REST de interoperabilidad (:8001) con validación estricta y respaldo local."""
    normalized_id = sanitize_and_normalize_id(citizen_id)
    safe_segment = quote(normalized_id, safe="")
    url = f"{settings.interop_api_url.rstrip('/')}/api/v1/citizens/{safe_segment}/verified-documents"
    payload: dict[str, Any]
    source = "interop-rest-api"

    try:
        if http_client is not None:
            response = http_client.get(url, timeout=3.0)
        else:
            with httpx.Client(timeout=3.0) as client:
                response = client.get(url)

        if response.status_code == 400:
            detail = response.json().get("detail", "Identificador ciudadano inválido")
            raise ValueError(detail)
        response.raise_for_status()
        payload = response.json()
    except (httpx.RequestError, httpx.HTTPStatusError):
        payload = _local_simulator_fallback(normalized_id)
        source = "interop-local-simulator"

    verified_map = {
        doc["doc_code"]: doc for doc in payload.get("verified_documents", [])
    }

    return InteropLookupResult(
        citizen_id=payload["citizen_id"],
        citizen_id_masked=payload["citizen_id_masked"],
        full_name=payload["full_name"],
        photo_url=payload.get("photo_url"),
        source=source,
        verified_by_code=verified_map,
    )
