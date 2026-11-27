"""Lógica de negocio de Fila Cero: turnos, posición, espera estimada y notificaciones."""

import math
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import PrevalidationReceipt, Procedure
from app.models.queue_entities import (
    ACTIVE_STATUSES,
    QueueDesk,
    QueueNotification,
    QueueService,
    QueueTicket,
)
from app.schemas.queue import CreateTicketRequest

STATUS_LABELS = {
    "waiting": "En espera",
    "next": "Próximo",
    "in_service": "En atención",
    "attended": "Atendido",
    "absent": "Ausente",
    "cancelled": "Cancelado",
}

CHANNEL_LABELS = {
    "web": "Aviso en pantalla",
    "telegram": "Telegram",
    "whatsapp": "WhatsApp",
    "email": "Correo",
    "sms": "SMS",
}


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def as_aware(value: Optional[datetime]) -> Optional[datetime]:
    """SQLite devuelve fechas sin zona horaria: se asumen UTC."""
    if value is None:
        return None
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def iso(value: Optional[datetime]) -> Optional[str]:
    aware = as_aware(value)
    return aware.isoformat() if aware else None


def mask_cedula(cedula: str) -> str:
    """V-18452910 → V-18***910 (privacidad en pantallas públicas)."""
    prefix, _, digits = cedula.partition("-")
    if len(digits) < 6:
        return f"{prefix}-***"
    return f"{prefix}-{digits[:2]}***{digits[-3:]}"


# ---------------------------------------------------------------- consultas base


def get_service_or_404(db: Session, code: str) -> QueueService:
    service = db.scalar(
        select(QueueService).where(
            QueueService.code == code.upper(), QueueService.is_active.is_(True)
        )
    )
    if service is None:
        raise HTTPException(status_code=404, detail=f"Servicio de atención '{code}' no encontrado")
    return service


def get_ticket_or_404(db: Session, code: str) -> QueueTicket:
    ticket = db.scalar(select(QueueTicket).where(QueueTicket.code == code.upper()))
    if ticket is None:
        raise HTTPException(status_code=404, detail=f"Turno '{code}' no encontrado")
    return ticket


def waiting_tickets(db: Session, service_id: int) -> list[QueueTicket]:
    return list(
        db.scalars(
            select(QueueTicket)
            .where(QueueTicket.service_id == service_id, QueueTicket.status == "waiting")
            .order_by(QueueTicket.id)
        )
    )


def active_desks_count(db: Session, service_id: int) -> int:
    return (
        db.scalar(
            select(func.count(QueueDesk.id)).where(
                QueueDesk.service_id == service_id, QueueDesk.is_active.is_(True)
            )
        )
        or 0
    )


def people_ahead(db: Session, ticket: QueueTicket) -> int:
    if ticket.status != "waiting":
        return 0
    return (
        db.scalar(
            select(func.count(QueueTicket.id)).where(
                QueueTicket.service_id == ticket.service_id,
                QueueTicket.status == "waiting",
                QueueTicket.id < ticket.id,
            )
        )
        or 0
    )


def effective_avg_minutes(db: Session, service: QueueService) -> float:
    """Promedio real de atención (últimos 10 turnos) o el valor base del servicio."""
    rows = db.execute(
        select(QueueTicket.called_at, QueueTicket.finished_at)
        .where(
            QueueTicket.service_id == service.id,
            QueueTicket.status == "attended",
            QueueTicket.called_at.is_not(None),
            QueueTicket.finished_at.is_not(None),
        )
        .order_by(QueueTicket.finished_at.desc())
        .limit(10)
    ).all()
    durations = [
        (as_aware(end) - as_aware(start)).total_seconds() / 60 for start, end in rows
    ]
    durations = [d for d in durations if d > 0]
    if len(durations) >= 3:
        return max(1.0, sum(durations) / len(durations))
    return float(service.avg_minutes)


def estimate_wait_minutes(db: Session, service: QueueService, ahead: int) -> int:
    """Espera = personas delante × promedio ÷ taquillas activas (+ medio turno si hay atención en curso)."""
    desks = max(1, active_desks_count(db, service.id))
    avg = effective_avg_minutes(db, service)
    in_service = db.scalar(
        select(func.count(QueueTicket.id)).where(
            QueueTicket.service_id == service.id, QueueTicket.status == "in_service"
        )
    )
    residual = (avg / 2) if in_service else 0
    return int(math.ceil((ahead * avg) / desks + residual)) if (ahead or residual) else 0


def now_serving(db: Session, service_id: int) -> tuple[Optional[str], Optional[str]]:
    """Último turno llamado del servicio y su taquilla (en atención o, si no hay, el más reciente)."""
    ticket = db.scalar(
        select(QueueTicket)
        .where(QueueTicket.service_id == service_id, QueueTicket.last_called_at.is_not(None))
        .order_by(QueueTicket.last_called_at.desc(), QueueTicket.id.desc())
        .limit(1)
    )
    if ticket is None:
        return None, None
    return ticket.code, ticket.desk.name if ticket.desk else None


def display_status(ticket: QueueTicket, ahead: int, threshold: int) -> str:
    if ticket.status == "waiting" and ahead <= threshold:
        return "next"
    return ticket.status


def build_ticket_snapshot(db: Session, ticket: QueueTicket) -> dict:
    service = ticket.service
    ahead = people_ahead(db, ticket)
    status = display_status(ticket, ahead, service.notify_threshold)
    serving_code, serving_desk = now_serving(db, service.id)
    is_active = ticket.status in ACTIVE_STATUSES
    return {
        "code": ticket.code,
        "service_code": service.code,
        "service_name": service.name,
        "status": status,
        "status_label": STATUS_LABELS[status],
        "position": ahead + 1 if ticket.status == "waiting" else None,
        "people_ahead": ahead,
        "estimated_wait_minutes": (
            estimate_wait_minutes(db, service, ahead) if ticket.status == "waiting" else 0
        ),
        "notify_threshold": service.notify_threshold,
        "now_serving_code": serving_code,
        "now_serving_desk": serving_desk,
        "desk_name": ticket.desk.name if ticket.desk else None,
        "full_name": ticket.full_name,
        "cedula_masked": mask_cedula(ticket.cedula),
        "contact_channel": ticket.contact_channel,
        "receipt_code": ticket.receipt_code,
        "procedure_title": ticket.procedure_title,
        "recall_count": ticket.recall_count,
        "created_at": iso(ticket.created_at),
        "called_at": iso(ticket.called_at),
        "finished_at": iso(ticket.finished_at),
        "is_active": is_active,
        "notifications": [
            {
                "kind": n.kind,
                "channel": n.channel,
                "message": n.message,
                "created_at": iso(n.created_at),
                "delivery": "simulado" if n.channel != "web" else "en pantalla",
            }
            for n in ticket.notifications
        ],
    }


# ---------------------------------------------------------------- notificaciones


def _emit_notification(db: Session, ticket: QueueTicket, kind: str, text: str) -> None:
    """Registra la alerta; los canales externos se simulan (Telegram/WhatsApp/correo/SMS)."""
    channel = ticket.contact_channel
    if channel == "web":
        message = text
    else:
        destination = ticket.contact_value or "contacto registrado"
        message = f"[{CHANNEL_LABELS[channel]} → {destination}] {text}"
    db.add(QueueNotification(ticket_id=ticket.id, kind=kind, channel=channel, message=message))


def refresh_proximity_alerts(db: Session, service: QueueService) -> None:
    """Dispara (una sola vez por turno) la alerta cuando faltan ≤ N turnos."""
    for ahead, ticket in enumerate(waiting_tickets(db, service.id)):
        if ahead > service.notify_threshold:
            break
        already = db.scalar(
            select(func.count(QueueNotification.id)).where(
                QueueNotification.ticket_id == ticket.id,
                QueueNotification.kind == "proximity",
            )
        )
        if not already:
            if ahead == 0:
                text = f"Turno {ticket.code}: eres el siguiente en ser llamado. Acércate a la sala."
            else:
                text = (
                    f"Turno {ticket.code}: faltan {ahead} turno(s) antes del tuyo. "
                    "Dirígete a la oficina."
                )
            _emit_notification(db, ticket, "proximity", text)


# ---------------------------------------------------------------- acciones ciudadano


def create_ticket(db: Session, payload: CreateTicketRequest) -> QueueTicket:
    service = get_service_or_404(db, payload.service_code)

    duplicate = db.scalar(
        select(QueueTicket).where(
            QueueTicket.cedula == payload.cedula,
            QueueTicket.service_id == service.id,
            QueueTicket.status.in_(ACTIVE_STATUSES),
        )
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=409,
            detail=(
                f"La cédula {payload.cedula} ya tiene el turno activo {duplicate.code} "
                f"en «{service.name}». Consúltalo con tu cédula para recuperarlo."
            ),
        )

    procedure_title = None
    if payload.receipt_code:
        receipt = db.scalar(
            select(PrevalidationReceipt).where(
                PrevalidationReceipt.receipt_code == payload.receipt_code.strip().upper()
            )
        )
        if receipt is None:
            raise HTTPException(
                status_code=422, detail="El comprobante indicado no existe o no es válido."
            )
        procedure = db.get(Procedure, receipt.procedure_id)
        procedure_title = procedure.title if procedure else None

    last_sequence = (
        db.scalar(
            select(func.max(QueueTicket.sequence)).where(QueueTicket.service_id == service.id)
        )
        or 0
    )
    sequence = last_sequence + 1
    ticket = QueueTicket(
        code=f"{service.code}-{sequence:03d}",
        sequence=sequence,
        service_id=service.id,
        cedula=payload.cedula,
        full_name=payload.full_name,
        contact_channel=payload.contact_channel,
        contact_value=payload.contact_value,
        receipt_code=payload.receipt_code.strip().upper() if payload.receipt_code else None,
        procedure_title=procedure_title,
        status="waiting",
    )
    db.add(ticket)
    try:
        db.flush()
        refresh_proximity_alerts(db, service)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Conflicto de concurrencia al asignar turno. Intenta nuevamente en un instante.",
        ) from exc
    db.refresh(ticket)
    return ticket


def cancel_ticket(db: Session, ticket: QueueTicket) -> QueueTicket:
    if ticket.status != "waiting":
        raise HTTPException(
            status_code=409, detail="Solo se puede cancelar un turno que está en espera."
        )
    ticket.status = "cancelled"
    ticket.finished_at = utc_now()
    db.flush()
    refresh_proximity_alerts(db, ticket.service)
    db.commit()
    db.refresh(ticket)
    return ticket


def find_tickets_by_cedula(db: Session, cedula: str, include_closed: bool) -> list[QueueTicket]:
    base = select(QueueTicket).where(QueueTicket.cedula == cedula)
    active = list(
        db.scalars(base.where(QueueTicket.status.in_(ACTIVE_STATUSES)).order_by(QueueTicket.id))
    )
    if active or not include_closed:
        return active
    return list(db.scalars(base.order_by(QueueTicket.id.desc()).limit(3)))


# ---------------------------------------------------------------- acciones operador


def get_desk_or_404(db: Session, desk_id: int) -> QueueDesk:
    desk = db.get(QueueDesk, desk_id)
    if desk is None or not desk.is_active:
        raise HTTPException(status_code=404, detail="Taquilla no encontrada")
    return desk


def current_ticket(db: Session, desk: QueueDesk) -> Optional[QueueTicket]:
    return db.scalar(
        select(QueueTicket).where(
            QueueTicket.desk_id == desk.id, QueueTicket.status == "in_service"
        )
    )


def call_next(db: Session, desk: QueueDesk) -> QueueTicket:
    current = current_ticket(db, desk)
    if current is not None:
        raise HTTPException(
            status_code=409,
            detail=f"Finaliza el turno {current.code} (atendido o ausente) antes de llamar al siguiente.",
        )
    queue = waiting_tickets(db, desk.service_id)
    if not queue:
        raise HTTPException(
            status_code=404,
            detail=f"No hay turnos en espera para «{desk.service.name}».",
        )
    ticket = queue[0]
    now = utc_now()
    ticket.status = "in_service"
    ticket.desk_id = desk.id
    ticket.called_at = now
    ticket.last_called_at = now
    db.flush()
    _emit_notification(
        db, ticket, "turn", f"Turno {ticket.code}: es tu turno. Pasa a la {desk.name}."
    )
    refresh_proximity_alerts(db, desk.service)
    db.commit()
    db.refresh(ticket)
    return ticket


def recall(db: Session, desk: QueueDesk) -> QueueTicket:
    ticket = current_ticket(db, desk)
    if ticket is None:
        raise HTTPException(status_code=409, detail="No hay un turno en atención para re-llamar.")
    ticket.recall_count += 1
    ticket.last_called_at = utc_now()
    _emit_notification(
        db,
        ticket,
        "recall",
        f"Turno {ticket.code}: te estamos llamando de nuevo (llamado #{ticket.recall_count + 1}). "
        f"Pasa a la {desk.name}.",
    )
    db.commit()
    db.refresh(ticket)
    return ticket


def finish(db: Session, desk: QueueDesk, outcome: str) -> QueueTicket:
    """outcome: attended | absent | cancelled."""
    ticket = current_ticket(db, desk)
    if ticket is None:
        raise HTTPException(status_code=409, detail="No hay un turno en atención en esta taquilla.")
    ticket.status = outcome
    ticket.finished_at = utc_now()
    db.commit()
    db.refresh(ticket)
    return ticket


# ---------------------------------------------------------------- vistas agregadas


def build_services_overview(db: Session) -> list[dict]:
    result = []
    for service in db.scalars(
        select(QueueService).where(QueueService.is_active.is_(True)).order_by(QueueService.code)
    ):
        waiting = len(waiting_tickets(db, service.id))
        serving_code, _ = now_serving(db, service.id)
        result.append(
            {
                "code": service.code,
                "name": service.name,
                "description": service.description,
                "avg_minutes": int(round(effective_avg_minutes(db, service))),
                "waiting_count": waiting,
                "estimated_wait_minutes": estimate_wait_minutes(db, service, waiting),
                "desks_count": active_desks_count(db, service.id),
                "now_serving_code": serving_code,
            }
        )
    return result


def build_public_board(db: Session) -> dict:
    desks = []
    for desk in db.scalars(
        select(QueueDesk).where(QueueDesk.is_active.is_(True)).order_by(QueueDesk.id)
    ):
        ticket = current_ticket(db, desk)
        desks.append(
            {
                "id": desk.id,
                "name": desk.name,
                "service_code": desk.service.code,
                "service_name": desk.service.name,
                "current_code": ticket.code if ticket else None,
                "recall_count": ticket.recall_count if ticket else 0,
            }
        )
    recent = db.scalars(
        select(QueueTicket)
        .where(QueueTicket.last_called_at.is_not(None))
        .order_by(QueueTicket.last_called_at.desc(), QueueTicket.id.desc())
        .limit(8)
    )
    return {
        "desks": desks,
        "recent_calls": [
            {
                "code": t.code,
                "service_name": t.service.name,
                "desk_name": t.desk.name if t.desk else None,
                "called_at": iso(t.last_called_at),
                "status": t.status,
            }
            for t in recent
        ],
        "services": build_services_overview(db),
        "generated_at": iso(utc_now()),
    }


def build_operator_desks(db: Session) -> list[dict]:
    """Vista autenticada: taquillas con turno actual y cola visible del servicio."""
    result = []
    for desk in db.scalars(
        select(QueueDesk).where(QueueDesk.is_active.is_(True)).order_by(QueueDesk.id)
    ):
        ticket = current_ticket(db, desk)
        queue = waiting_tickets(db, desk.service_id)
        result.append(
            {
                "id": desk.id,
                "name": desk.name,
                "service_code": desk.service.code,
                "service_name": desk.service.name,
                "waiting_count": len(queue),
                "current": build_ticket_snapshot(db, ticket) if ticket else None,
                "queue_preview": [
                    {
                        "code": t.code,
                        "full_name": t.full_name,
                        "cedula_masked": mask_cedula(t.cedula),
                        "procedure_title": t.procedure_title,
                        "receipt_code": t.receipt_code,
                    }
                    for t in queue[:6]
                ],
            }
        )
    return result
