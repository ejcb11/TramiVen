import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

CEDULA_PATTERN = re.compile(r"^([VEve])?-?\s*(\d{5,9})$")
NAME_PATTERN = re.compile(
    r"^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?:[\s'-][A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$"
)
PHONE_ALLOWED_CHARS = re.compile(r"^[\d\s+\-()]+$")
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
TELEGRAM_PATTERN = re.compile(r"^@?[A-Za-z0-9_]{3,32}$")

ContactChannel = Literal["web", "telegram", "whatsapp", "email", "sms"]


class CreateTicketRequest(BaseModel):
    """Datos mínimos de identificación para solicitar un turno."""

    service_code: str = Field(min_length=1, max_length=2)
    cedula: str = Field(min_length=5, max_length=16)
    full_name: str = Field(min_length=2, max_length=120)
    contact_channel: ContactChannel = "web"
    contact_value: Optional[str] = Field(default=None, max_length=120)
    receipt_code: Optional[str] = Field(default=None, max_length=64)

    @field_validator("cedula")
    @classmethod
    def validate_cedula(cls, value: str) -> str:
        match = CEDULA_PATTERN.match(value.strip())
        if not match:
            raise ValueError(
                "Cédula inválida. Elige V o E e ingresa solo números (5 a 9 dígitos)."
            )
        prefix = (match.group(1) or "V").upper()
        return f"{prefix}-{match.group(2)}"

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Indica tu nombre completo (mínimo 2 letras).")
        if not NAME_PATTERN.fullmatch(cleaned):
            raise ValueError(
                "El nombre solo puede contener letras y espacios (no se permiten números ni símbolos)."
            )
        return cleaned

    @model_validator(mode="after")
    def validate_contact(self):
        value = (self.contact_value or "").strip()
        if self.contact_channel == "web":
            self.contact_value = None
            return self
        if not value:
            raise ValueError("Indica el dato de contacto para el canal seleccionado.")

        if self.contact_channel in ("whatsapp", "sms"):
            if not PHONE_ALLOWED_CHARS.fullmatch(value):
                raise ValueError(
                    "El número de teléfono solo puede contener dígitos (sin letras)."
                )
            digits = re.sub(r"\D", "", value)
            if not (10 <= len(digits) <= 15):
                raise ValueError(
                    "El número de teléfono debe tener entre 10 y 15 dígitos (ej. +58 4141234567)."
                )
            self.contact_value = value
            return self

        if self.contact_channel == "email":
            if not EMAIL_PATTERN.fullmatch(value):
                raise ValueError("Correo electrónico inválido (ej. nombre@correo.com).")
            self.contact_value = value.lower()
            return self

        if self.contact_channel == "telegram":
            if not TELEGRAM_PATTERN.fullmatch(value):
                raise ValueError(
                    "Usuario de Telegram inválido (solo letras, números y _, sin espacios)."
                )
            self.contact_value = value if value.startswith("@") else f"@{value}"
            return self

        self.contact_value = value
        return self


class NotificationOut(BaseModel):
    kind: str
    channel: str
    message: str
    created_at: str
    delivery: str = "simulado"


class TicketOut(BaseModel):
    """Estado completo y legible del turno para la vista ciudadana."""

    code: str
    service_code: str
    service_name: str
    status: str
    status_label: str
    position: Optional[int] = None
    people_ahead: int = 0
    estimated_wait_minutes: int = 0
    notify_threshold: int
    now_serving_code: Optional[str] = None
    now_serving_desk: Optional[str] = None
    desk_name: Optional[str] = None
    full_name: str
    cedula_masked: str
    contact_channel: str
    receipt_code: Optional[str] = None
    procedure_title: Optional[str] = None
    recall_count: int = 0
    created_at: str
    called_at: Optional[str] = None
    finished_at: Optional[str] = None
    is_active: bool
    notifications: list[NotificationOut] = []


class ServiceOut(BaseModel):
    code: str
    name: str
    description: str
    avg_minutes: int
    waiting_count: int
    estimated_wait_minutes: int
    desks_count: int
    now_serving_code: Optional[str] = None


class DeskActionRequest(BaseModel):
    cancel: bool = False
