import asyncio
import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, sessionmaker

from app.database import get_db
from app.models import OfficialUser
from app.schemas.queue import (
    CreateTicketRequest,
    DeskActionRequest,
    ServiceOut,
    TicketOut,
)
from app.services import queue_service as qs
from app.services.auth_service import get_current_official
from app.services.rate_limiter import enforce_ticket_rate_limit

router = APIRouter(prefix="/api/v1/queue", tags=["Fila Cero · Turnos"])


def _snapshot_by_code(db: Session, code: str) -> dict:
    return qs.build_ticket_snapshot(db, qs.get_ticket_or_404(db, code))


# ------------------------------------------------------------------ público


@router.get("/services", response_model=list[ServiceOut], summary="Servicios y espera actual")
def list_services(db: Session = Depends(get_db)):
    return qs.build_services_overview(db)


@router.post(
    "/tickets",
    response_model=TicketOut,
    status_code=201,
    summary="Solicitar turno (remoto o presencial)",
    dependencies=[Depends(enforce_ticket_rate_limit)],
)
def request_ticket(payload: CreateTicketRequest, db: Session = Depends(get_db)):
    ticket = qs.create_ticket(db, payload)
    return qs.build_ticket_snapshot(db, ticket)


@router.get(
    "/tickets",
    response_model=list[TicketOut],
    summary="Recuperar turnos activos por cédula (reconexión)",
)
def recover_tickets_by_cedula(
    cedula: str = Query(min_length=5, max_length=16),
    include_closed: bool = False,
    db: Session = Depends(get_db),
):
    try:
        normalized = CreateTicketRequest.validate_cedula(cedula)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return [
        qs.build_ticket_snapshot(db, t)
        for t in qs.find_tickets_by_cedula(db, normalized, include_closed)
    ]


@router.get("/tickets/{code}", response_model=TicketOut, summary="Estado de un turno")
def get_ticket(code: str, db: Session = Depends(get_db)):
    return _snapshot_by_code(db, code)


@router.post("/tickets/{code}/cancel", response_model=TicketOut, summary="Cancelar mi turno")
def cancel_ticket(code: str, db: Session = Depends(get_db)):
    ticket = qs.cancel_ticket(db, qs.get_ticket_or_404(db, code))
    return qs.build_ticket_snapshot(db, ticket)


@router.get("/tickets/{code}/stream", summary="Seguimiento en tiempo real (Server-Sent Events)")
async def stream_ticket(
    code: str,
    request: Request,
    max_events: Optional[int] = Query(default=None, ge=1, le=1000),
    interval: float = Query(default=2.0, ge=0.1, le=30.0),
    db: Session = Depends(get_db),
):
    """Emite el estado del turno cada vez que cambia; cierra al finalizar la atención.

    El cliente usa `EventSource`; si la conexión cae, el navegador reintenta solo y
    el primer evento tras reconectar entrega el estado vigente (resiliencia).
    """
    qs.get_ticket_or_404(db, code)  # 404 temprano
    session_factory = sessionmaker(bind=db.get_bind(), autoflush=False)
    ticket_code = code.upper()

    async def event_source():
        last_payload = None
        sent = 0
        idle_ticks = 0
        while True:
            if await request.is_disconnected():
                break
            with session_factory() as session:
                snapshot = qs.build_ticket_snapshot(
                    session, qs.get_ticket_or_404(session, ticket_code)
                )
            payload = json.dumps(snapshot, ensure_ascii=False)
            if payload != last_payload:
                last_payload = payload
                sent += 1
                idle_ticks = 0
                yield f"event: snapshot\ndata: {payload}\n\n"
                if not snapshot["is_active"] or (max_events and sent >= max_events):
                    break
            else:
                idle_ticks += 1
                if idle_ticks % 8 == 0:
                    yield ": ping\n\n"
            await asyncio.sleep(interval)

    return StreamingResponse(
        event_source(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/board", summary="Pantalla pública de sala de espera")
def public_board(db: Session = Depends(get_db)):
    return qs.build_public_board(db)


# ------------------------------------------------------------------ operador


@router.get("/desks", summary="Taquillas y colas (operador autenticado)")
def operator_desks(
    db: Session = Depends(get_db),
    _official: OfficialUser = Depends(get_current_official),
):
    return qs.build_operator_desks(db)


@router.post("/desks/{desk_id}/call-next", response_model=TicketOut, summary="Llamar siguiente")
def desk_call_next(
    desk_id: int,
    db: Session = Depends(get_db),
    _official: OfficialUser = Depends(get_current_official),
):
    ticket = qs.call_next(db, qs.get_desk_or_404(db, desk_id))
    return qs.build_ticket_snapshot(db, ticket)


@router.post("/desks/{desk_id}/recall", response_model=TicketOut, summary="Re-llamar turno")
def desk_recall(
    desk_id: int,
    db: Session = Depends(get_db),
    _official: OfficialUser = Depends(get_current_official),
):
    ticket = qs.recall(db, qs.get_desk_or_404(db, desk_id))
    return qs.build_ticket_snapshot(db, ticket)


@router.post("/desks/{desk_id}/attend", response_model=TicketOut, summary="Marcar como atendido")
def desk_attend(
    desk_id: int,
    db: Session = Depends(get_db),
    _official: OfficialUser = Depends(get_current_official),
):
    ticket = qs.finish(db, qs.get_desk_or_404(db, desk_id), "attended")
    return qs.build_ticket_snapshot(db, ticket)


@router.post(
    "/desks/{desk_id}/absent", response_model=TicketOut, summary="Marcar ausente o cancelar"
)
def desk_absent(
    desk_id: int,
    payload: DeskActionRequest = DeskActionRequest(),
    db: Session = Depends(get_db),
    _official: OfficialUser = Depends(get_current_official),
):
    outcome = "cancelled" if payload.cancel else "absent"
    ticket = qs.finish(db, qs.get_desk_or_404(db, desk_id), outcome)
    return qs.build_ticket_snapshot(db, ticket)
