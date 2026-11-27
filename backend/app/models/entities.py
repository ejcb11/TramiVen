from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    """Retorna la fecha y hora actual en UTC con zona horaria."""
    return datetime.now(timezone.utc)


class Institution(Base):
    """Ente u organismo público responsable de trámites."""

    __tablename__ = "institutions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    logo_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    procedures: Mapped[list["Procedure"]] = relationship(
        back_populates="institution", cascade="all, delete-orphan"
    )
    official_users: Mapped[list["OfficialUser"]] = relationship(
        back_populates="institution"
    )


class OfficialUser(Base):
    """Funcionario público autorizado para gestionar requisitos en el backoffice."""

    __tablename__ = "official_users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    institution_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("institutions.id", ondelete="SET NULL"), nullable=True
    )
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="official", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    institution: Mapped[Optional["Institution"]] = relationship(back_populates="official_users")


class Procedure(Base):
    """Trámite público con su ficha técnica estandarizada."""

    __tablename__ = "procedures"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    institution_id: Mapped[int] = mapped_column(
        ForeignKey("institutions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_time: Mapped[str] = mapped_column(String(100), nullable=False)
    cost_text: Mapped[str] = mapped_column(String(120), nullable=False)
    validity_period: Mapped[str] = mapped_column(String(100), nullable=False)
    attention_channel: Mapped[str] = mapped_column(String(80), nullable=False)
    offices_info: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    institution: Mapped["Institution"] = relationship(back_populates="procedures")
    versions: Mapped[list["ProcedureVersion"]] = relationship(
        back_populates="procedure",
        cascade="all, delete-orphan",
        order_by="ProcedureVersion.version_number.desc()",
    )


class ProcedureVersion(Base):
    """Versión inmutable/trazable de reglas y requisitos de un trámite."""

    __tablename__ = "procedure_versions"
    __table_args__ = (
        UniqueConstraint("procedure_id", "version_number", name="uq_procedure_version"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    procedure_id: Mapped[int] = mapped_column(
        ForeignKey("procedures.id", ondelete="CASCADE"), nullable=False, index=True
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    change_notes: Mapped[str] = mapped_column(Text, nullable=False, default="Versión inicial")
    updated_by: Mapped[Optional[int]] = mapped_column(
        ForeignKey("official_users.id", ondelete="SET NULL"), nullable=True
    )
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    procedure: Mapped["Procedure"] = relationship(back_populates="versions")
    questions: Mapped[list["ConditionalQuestion"]] = relationship(
        back_populates="version",
        cascade="all, delete-orphan",
        order_by="ConditionalQuestion.display_order",
    )
    requirements: Mapped[list["Requirement"]] = relationship(
        back_populates="version",
        cascade="all, delete-orphan",
        order_by="Requirement.display_order",
    )


class ConditionalQuestion(Base):
    """Pregunta dinámica (2 a 4 por trámite) para el motor 'Mi Caso Exacto'."""

    __tablename__ = "conditional_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    version_id: Mapped[int] = mapped_column(
        ForeignKey("procedure_versions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_key: Mapped[str] = mapped_column(String(64), nullable=False)
    prompt: Mapped[str] = mapped_column(String(255), nullable=False)
    options_json: Mapped[list] = mapped_column(JSON, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    version: Mapped["ProcedureVersion"] = relationship(back_populates="questions")


class Requirement(Base):
    """Recaudo exigido por una versión de trámite, opcionalmente condicionado y verificable por interoperabilidad."""

    __tablename__ = "requirements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    version_id: Mapped[int] = mapped_column(
        ForeignKey("procedure_versions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    interop_doc_code: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, index=True)
    condition_key: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    condition_value: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    is_mandatory: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    allowed_formats: Mapped[str] = mapped_column(String(64), default="pdf,jpg,png", nullable=False)
    max_size_mb: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    version: Mapped["ProcedureVersion"] = relationship(back_populates="requirements")


class PrevalidationReceipt(Base):
    """Comprobante verificable (QR/PDF) generado tras pre-validar documentos."""

    __tablename__ = "prevalidation_receipts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    receipt_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    procedure_id: Mapped[int] = mapped_column(
        ForeignKey("procedures.id", ondelete="CASCADE"), nullable=False
    )
    version_id: Mapped[int] = mapped_column(
        ForeignKey("procedure_versions.id", ondelete="CASCADE"), nullable=False
    )
    citizen_doc_masked: Mapped[str] = mapped_column(String(32), nullable=False)
    summary_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
