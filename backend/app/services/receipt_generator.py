import base64
import hashlib
import hmac
from io import BytesIO
import secrets
from typing import Any

import qrcode
from PIL import ImageDraw
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from app.config import settings


def generate_receipt_code() -> str:
    """Genera un código único legible para presentar en taquilla."""
    return f"TRM-2026-{secrets.token_hex(3).upper()}"


def compute_integrity_hash(
    receipt_code: str,
    procedure_slug: str,
    version_number: int,
    citizen_masked: str,
) -> str:
    """Calcula firma HMAC-SHA256 corta para respaldar autenticidad del comprobante."""
    message = f"{receipt_code}|{procedure_slug}|v{version_number}|{citizen_masked}"
    digest = hmac.new(
        settings.jwt_secret_key.encode("utf-8"),
        message.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return digest[:16].upper()


def generate_qr_png_bytes(data_text: str) -> bytes:
    """Genera código QR con corrección alta (H) y blasón tricolor institucional en el centro."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=8,
        border=2,
    )
    qr.add_data(data_text)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0b2249", back_color="white").convert("RGBA")

    # Incrusta un pequeño escudo tricolor centrado (~20% del ancho, seguro con ERROR_CORRECT_H 30%)
    w, h = img.size
    box = int(min(w, h) * 0.22)
    cx, cy = w // 2, h // 2
    half = box // 2
    pad = max(4, box // 10)

    draw = ImageDraw.Draw(img)
    # Reserva blanca con borde azul marino
    draw.rounded_rectangle(
        [cx - half - pad, cy - half - pad, cx + half + pad, cy + half + pad],
        radius=max(6, box // 6),
        fill=(255, 255, 255, 255),
        outline=(11, 34, 73, 255),
        width=2,
    )
    # Blasón de 3 cuarteles (rojo, amarillo, azul)
    top = cy - half + 2
    mid = cy
    bot = cy + half - 2
    left = cx - half + 3
    right = cx + half - 3
    draw.rectangle([left, top, cx, mid], fill=(220, 38, 38, 255))
    draw.rectangle([cx, top, right, mid], fill=(250, 204, 21, 255))
    draw.rectangle([left, mid, right, bot], fill=(29, 78, 216, 255))
    draw.rectangle(
        [left, top, right, bot],
        outline=(202, 138, 4, 255),
        width=2,
    )

    buffer = BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


def generate_qr_data_url(data_text: str) -> str:
    """Convierte el PNG del código QR en un Data URI listo para React."""
    b64 = base64.b64encode(generate_qr_png_bytes(data_text)).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _pdf_safe_text(text: str) -> str:
    """Normaliza caracteres fuera de Latin-1 para compatibilidad total con fuentes estándar PDF."""
    replacements = {
        "—": "-",
        "–": "-",
        "“": '"',
        "”": '"',
        "’": "'",
        "•": "-",
        "✓": "[OK]",
    }
    out = text
    for src, dst in replacements.items():
        out = out.replace(src, dst)
    return out.encode("latin-1", errors="replace").decode("latin-1")


def _wrap_line(text: str, max_chars: int = 86) -> list[str]:
    words = _pdf_safe_text(text).split()
    if not words:
        return [""]
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        if len(current) + 1 + len(word) <= max_chars:
            current = f"{current} {word}"
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def build_receipt_pdf_bytes(summary: dict[str, Any]) -> bytes:
    """Construye en memoria el PDF oficial de Pre-validación y Ruta de Taquilla."""
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter

    # Cintillo superior tricolor institucional
    c.setFillColorRGB(0.98, 0.80, 0.08)
    c.rect(0, height - 10, width / 3, 10, stroke=0, fill=1)
    c.setFillColorRGB(0.11, 0.31, 0.85)
    c.rect(width / 3, height - 10, width / 3, 10, stroke=0, fill=1)
    c.setFillColorRGB(0.86, 0.15, 0.15)
    c.rect(2 * width / 3, height - 10, width / 3, 10, stroke=0, fill=1)

    # Cabecera gubernamental
    c.setFillColorRGB(0.04, 0.13, 0.29)
    c.rect(0, height - 92, width, 82, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(40, height - 42, "VEN-TRAMITES | COMPROBANTE DE PRE-VALIDACION")
    c.setFont("Helvetica", 9)
    c.drawString(
        40,
        height - 58,
        "Republica Bolivariana de Venezuela - Ruta de Atencion y Cero Duplicidad Documental",
    )
    c.drawString(
        40,
        height - 74,
        _pdf_safe_text(
            f"Codigo: {summary['receipt_code']}   |   Firma HMAC: {summary['integrity_hash']}"
        ),
    )

    # QR incrustado arriba a la derecha debajo de la cabecera
    qr_png = generate_qr_png_bytes(summary["verification_url"])
    c.drawImage(
        ImageReader(BytesIO(qr_png)),
        width - 145,
        height - 215,
        width=105,
        height=105,
        preserveAspectRatio=True,
    )

    # Datos de la Ruta de Atención
    y = height - 120
    c.setFillColorRGB(0.06, 0.09, 0.16)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(
        40,
        y,
        _pdf_safe_text(f"{summary['institution_code']} - {summary['procedure_title']}"),
    )
    y -= 18
    c.setFont("Helvetica", 9.5)
    info_lines = [
        f"Ciudadano: {summary['citizen_doc_masked']}   |   Version normativa: v{summary['version_number']}",
        f"Canal de atencion: {summary['attention_channel']}",
        f"Tiempo estimado: {summary['estimated_time']}   |   Arancel: {summary['cost_text']}",
        f"Estado de recaudos: {summary['ready_count']} de {summary['total_applicable']} listos/validados",
    ]
    for line in info_lines:
        c.drawString(40, y, _pdf_safe_text(line)[:76])
        y -= 15

    y -= 6
    c.setFont("Helvetica-Bold", 10)
    c.drawString(40, y, "Ubicacion / Ruta de presentacion en taquilla:")
    y -= 14
    c.setFont("Helvetica", 9)
    for wline in _wrap_line(summary["offices_info"], max_chars=68):
        c.drawString(40, y, wline)
        y -= 13

    # Listado detallado de recaudos
    y -= 14
    c.setStrokeColorRGB(0.82, 0.85, 0.90)
    c.line(40, y, width - 40, y)
    y -= 18
    c.setFont("Helvetica-Bold", 11)
    c.drawString(40, y, "Detalle de Verificacion de Requisitos Aplicables:")
    y -= 18

    status_labels = {
        "VALIDATED_BY_STATE": "[EXONERADO - VALIDADO POR EL ESTADO]",
        "PRE_UPLOADED": "[ARCHIVO PRE-CARGADO Y VERIFICADO]",
        "CHECKED_READY": "[MARCADO LISTO POR EL CIUDADANO]",
        "PENDING_AT_COUNTER": "[PENDIENTE POR CONSIGNAR EN TAQUILLA]",
    }

    for idx, item in enumerate(summary["items"], start=1):
        if y < 85:
            c.showPage()
            y = height - 50
        badge = status_labels.get(item["status"], item["status"])
        c.setFont("Helvetica-Bold", 9.5)
        c.drawString(40, y, _pdf_safe_text(f"{idx}. {item['name']}  {badge}"))
        y -= 13
        c.setFont("Helvetica", 8.5)
        for dline in _wrap_line(item["detail"], max_chars=92):
            c.drawString(54, y, dline)
            y -= 12
        y -= 5

    # Pie de página de autenticidad
    c.setFont("Helvetica-Oblique", 8)
    c.setFillColorRGB(0.35, 0.40, 0.48)
    c.drawString(
        40,
        36,
        _pdf_safe_text(
            f"Verifique este comprobante en linea ingresando el codigo {summary['receipt_code']} en {summary['verification_url']}"
        ),
    )

    c.showPage()
    c.save()
    return buffer.getvalue()
