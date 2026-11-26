from dataclasses import dataclass
import hashlib
from pathlib import Path
import re
import uuid

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"

_MAGIC_SIGNATURES: dict[str, tuple[bytes, ...]] = {
    "pdf": (b"%PDF-",),
    "jpg": (b"\xff\xd8\xff",),
    "jpeg": (b"\xff\xd8\xff",),
    "png": (b"\x89PNG\r\n\x1a\n",),
}


@dataclass
class ValidatedUploadResult:
    """Metadatos verificados de un documento pre-cargado por el ciudadano."""

    original_filename: str
    stored_filename: str
    extension: str
    size_kb: float
    sha256_short: str


def _sanitize_display_name(filename: str) -> str:
    base = Path(filename).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:100] or "documento"


def validate_and_store_upload(
    filename: str | None,
    content: bytes,
    allowed_formats_csv: str,
    max_size_mb: int,
    storage_dir: Path = UPLOAD_DIR,
) -> ValidatedUploadResult:
    """Valida extensión, tamaño máximo y firma binaria (magic bytes) antes de guardar."""
    if not filename or "." not in filename:
        raise ValueError("El archivo debe incluir nombre y extensión válida.")

    safe_name = _sanitize_display_name(filename)
    ext = safe_name.rsplit(".", 1)[-1].lower()

    allowed_set = {
        fmt.strip().lower()
        for fmt in allowed_formats_csv.split(",")
        if fmt.strip()
    }
    if "jpg" in allowed_set:
        allowed_set.add("jpeg")

    if ext not in allowed_set:
        allowed_label = ", ".join(sorted(allowed_set)).upper()
        raise ValueError(
            f"Formato '.{ext}' no permitido para este recaudo. Formatos aceptados: {allowed_label}."
        )

    size_bytes = len(content)
    if size_bytes == 0:
        raise ValueError("El archivo subido está vacío (0 bytes).")

    max_bytes = max_size_mb * 1024 * 1024
    if size_bytes > max_bytes:
        raise ValueError(
            f"El archivo ({size_bytes / (1024 * 1024):.2f} MB) excede el peso máximo permitido de {max_size_mb} MB."
        )

    expected_prefixes = _MAGIC_SIGNATURES.get(ext, ())
    if expected_prefixes and not any(content.startswith(sig) for sig in expected_prefixes):
        raise ValueError(
            f"Integridad rechazada: el contenido real del archivo no corresponde a un documento {ext.upper()} válido."
        )

    sha256_hex = hashlib.sha256(content).hexdigest()
    stored_filename = f"{uuid.uuid4().hex}.{ext}"
    storage_dir.mkdir(parents=True, exist_ok=True)
    (storage_dir / stored_filename).write_bytes(content)

    return ValidatedUploadResult(
        original_filename=safe_name,
        stored_filename=stored_filename,
        extension=ext,
        size_kb=round(size_bytes / 1024, 2),
        sha256_short=sha256_hex[:12],
    )
