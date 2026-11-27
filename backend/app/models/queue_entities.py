"""Entidades del módulo Fila Cero (gestión digital de turnos de atención ciudadana)."""

from datetime import datetime
from typing import Optional

from sqlalchemy import (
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
from app.models.entities import utc_now

# Estados persistidos del ticket. "Próximo" no se almacena: se deriva de la posición en cola.
ACTIVE_STATUSES = ("waiting", "in_service")
CLOSED_STATUSES = ("attended", "absent", "cancelled")


class QueueService(Base):
    """Servicio de atención ofrecido en taquilla (ej. Información General)."""

    __tablename__ = "queue_services"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(2), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    avg_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    notify_threshold: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    desks: Mapped[list["QueueDesk"]] = relationship(back_populates="service")
    tickets: Mapped[list["QueueTicket"]] = relationship(back_populates="service")


class QueueDesk(Base):
    """Taquilla física o virtual asignada a un servicio."""

    __tablename__ = "queue_desks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    service_id: Mapped[int] = mapped_column(
        ForeignKey("queue_services.id", ondelete="CASCADE"), nullable=False, index=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    service: Mapped["QueueService"] = relationship(back_populates="desks")


class QueueTicket(Base):
    """Turno solicitado por un ciudadano para un servicio."""

    __tablename__ = "queue_tickets"
    __table_args__ = (
        UniqueConstraint("service_id", "sequence", name="uq_queue_service_sequence"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False, index=True)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    service_id: Mapped[int] = mapped_column(
        ForeignKey("queue_services.id", ondelete="CASCADE"), nullable=False, index=True
    )
    desk_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("queue_desks.id", ondelete="SET NULL"), nullable=True
    )
    cedula: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    contact_channel: Mapped[str] = mapped_column(String(16), nullable=False, default="web")
    contact_value: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    # Vínculo opcional con el comprobante pre-validado de TramiVen
    receipt_code: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    procedure_title: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="waiting", index=True)
    recall_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    called_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_called_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    finished_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    service: Mapped["QueueService"] = relationship(back_populates="tickets")
    desk: Mapped[Optional["QueueDesk"]] = relationship()
    notifications: Mapped[list["QueueNotification"]] = relationship(
        back_populates="ticket",
        cascade="all, delete-orphan",
        order_by="QueueNotification.id",
    )


class QueueNotification(Base):
    """Alerta de proximidad/llamado emitida (o simulada) por canal de contacto."""

    __tablename__ = "queue_notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("queue_tickets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    kind: Mapped[str] = mapped_column(String(16), nullable=False)  # proximity | turn | recall
    channel: Mapped[str] = mapped_column(String(16), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    ticket: Mapped["QueueTicket"] = relationship(back_populates="notifications")
