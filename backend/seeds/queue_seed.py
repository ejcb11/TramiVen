"""Datos semilla de Fila Cero: 3 servicios, 4 taquillas y una cola de demostración."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.queue_entities import QueueDesk, QueueService, QueueTicket
from app.services.queue_service import utc_now

SERVICES_SEED = [
    ("A", "Información General", "Orientación sobre trámites, horarios y requisitos.", 5),
    ("B", "Recepción de Documentos", "Consignación y revisión de recaudos pre-validados.", 8),
    ("C", "Entrega de Certificados", "Retiro de documentos y certificados ya procesados.", 6),
]

DESKS_SEED = [
    ("Taquilla 1", "A"),
    ("Taquilla 2", "B"),
    ("Taquilla 3", "B"),
    ("Taquilla 4", "C"),
]

# (servicio, nombre, cédula, canal, contacto). Cédulas distintas a los perfiles interoperables de demo.
WAITING_SEED = [
    ("A", "Luisa Marcano", "V-10234567", "web", None),
    ("A", "Pedro Salazar", "V-11876543", "telegram", "@psalazar"),
    ("B", "Rosa Hernández", "V-9456123", "web", None),
    ("B", "Miguel Torres", "V-13567890", "whatsapp", "+58 414-5550123"),
    ("B", "Elena Ríos", "V-15432876", "web", None),
    ("B", "Jorge Medina", "V-16987654", "email", "jmedina@correo.ve"),
    ("B", "Carmen Díaz", "V-8123456", "web", None),
    ("C", "Andrés Peña", "V-14321098", "sms", "+58 424-5550456"),
]

ATTENDED_SEED = [
    ("A", "Teresa Núñez", "V-7654321", "Taquilla 1", 4),
    ("B", "Ramón Acosta", "V-12098765", "Taquilla 2", 9),
]


def seed_queue_data(db: Session) -> dict:
    """Idempotente: solo siembra si aún no existen servicios de Fila Cero."""
    if db.scalar(select(func.count(QueueService.id))):
        return {"queue_services_created": 0, "queue_desks_created": 0, "queue_tickets_created": 0}

    services = {}
    for code, name, description, avg in SERVICES_SEED:
        service = QueueService(code=code, name=name, description=description, avg_minutes=avg)
        db.add(service)
        services[code] = service
    db.flush()

    desks = {}
    for name, service_code in DESKS_SEED:
        desk = QueueDesk(name=name, service_id=services[service_code].id)
        db.add(desk)
        desks[name] = desk
    db.flush()

    sequences: dict[str, int] = {}

    def next_code(service_code: str) -> tuple[str, int]:
        sequences[service_code] = sequences.get(service_code, 0) + 1
        return f"{service_code}-{sequences[service_code]:03d}", sequences[service_code]

    now = utc_now()
    tickets_created = 0
    for service_code, name, cedula, desk_name, minutes in ATTENDED_SEED:
        code, seq = next_code(service_code)
        called = now - timedelta(minutes=minutes + 12)
        db.add(
            QueueTicket(
                code=code,
                sequence=seq,
                service_id=services[service_code].id,
                desk_id=desks[desk_name].id,
                cedula=cedula,
                full_name=name,
                status="attended",
                created_at=called - timedelta(minutes=10),
                called_at=called,
                last_called_at=called,
                finished_at=called + timedelta(minutes=minutes),
            )
        )
        tickets_created += 1

    for offset, (service_code, name, cedula, channel, contact) in enumerate(WAITING_SEED):
        code, seq = next_code(service_code)
        db.add(
            QueueTicket(
                code=code,
                sequence=seq,
                service_id=services[service_code].id,
                cedula=cedula,
                full_name=name,
                contact_channel=channel,
                contact_value=contact,
                status="waiting",
                created_at=now - timedelta(minutes=30 - offset * 3),
            )
        )
        tickets_created += 1

    db.commit()
    return {
        "queue_services_created": len(services),
        "queue_desks_created": len(desks),
        "queue_tickets_created": tickets_created,
    }
