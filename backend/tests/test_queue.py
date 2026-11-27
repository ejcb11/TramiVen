import json

from fastapi.testclient import TestClient

from tests.test_backoffice import _login, client  # noqa: F401  (fixture reutilizado)


def _ticket(client: TestClient, service="B", cedula="V-20111222", name="Ciudadano Prueba", **extra):
    payload = {"service_code": service, "cedula": cedula, "full_name": name, **extra}
    return client.post("/api/v1/queue/tickets", json=payload)


def _auth(client: TestClient) -> dict:
    return {"Authorization": f"Bearer {_login(client, 'superadmin', 'admin2026')}"}


def _desk_id(client: TestClient, name: str) -> int:
    desks = client.get("/api/v1/queue/desks", headers=_auth(client)).json()
    return next(d["id"] for d in desks if d["name"] == name)


def test_seed_has_services_and_desks(client):
    services = client.get("/api/v1/queue/services").json()
    assert {s["code"] for s in services} == {"A", "B", "C"}
    desks = client.get("/api/v1/queue/desks", headers=_auth(client)).json()
    assert len(desks) >= 2
    board = client.get("/api/v1/queue/board").json()
    assert len(board["desks"]) == 4 and board["recent_calls"]


def test_ticket_creation_position_and_dynamic_eta(client):
    res = _ticket(client)
    assert res.status_code == 201
    data = res.json()
    assert data["code"].startswith("B-")
    assert data["people_ahead"] == 5 and data["position"] == 6
    assert data["status"] == "waiting" and data["status_label"] == "En espera"
    assert data["estimated_wait_minutes"] == 20  # 5 delante × 8 min ÷ 2 taquillas
    assert "V-20" in data["cedula_masked"] and "111222" not in data["cedula_masked"]


def test_duplicate_active_ticket_same_cedula_service_is_blocked(client):
    assert _ticket(client).status_code == 201
    dup = _ticket(client)
    assert dup.status_code == 409 and "turno activo" in dup.json()["detail"]
    # Otro servicio con la misma cédula sí está permitido
    assert _ticket(client, service="A").status_code == 201


def test_cedula_name_and_contact_validation(client):
    # Cédula: acepta V y E con 5-9 dígitos; rechaza letras o longitudes inválidas
    assert _ticket(client, cedula="abc").status_code == 422
    assert _ticket(client, cedula="V-123ABC").status_code == 422
    assert _ticket(client, cedula="X-12345678").status_code == 422
    assert _ticket(client, cedula="V-1234").status_code == 422
    assert _ticket(client, cedula="E-82345678").status_code == 201
    assert _ticket(client, cedula="v18452910").json()["cedula_masked"].startswith("V-18")
    # Recuperación con cédula inválida devuelve 422 (no 500)
    assert client.get("/api/v1/queue/tickets", params={"cedula": "abcde"}).status_code == 422

    # Nombre: rechaza números y símbolos; acepta acentos, ñ, guion y apóstrofe
    assert _ticket(client, cedula="V-20222333", name="Juan 123").status_code == 422
    assert _ticket(client, cedula="V-20222333", name="Ana@Perez").status_code == 422
    assert _ticket(client, cedula="V-20222333", name="María José O'Connor-Pérez").status_code == 201

    # Teléfono (WhatsApp / SMS): rechaza letras y teléfonos cortos; acepta formato numérico
    assert _ticket(client, cedula="V-20333444", contact_channel="whatsapp", contact_value="0414abc5678").status_code == 422
    assert _ticket(client, cedula="V-20333444", contact_channel="sms", contact_value="12345").status_code == 422
    assert _ticket(client, cedula="V-20333444", contact_channel="whatsapp", contact_value="+58 4141234567").status_code == 201

    # Telegram y correo
    assert _ticket(client, cedula="V-20444555", contact_channel="telegram").status_code == 422
    assert _ticket(client, cedula="V-20444555", contact_channel="telegram", contact_value="@con espacio").status_code == 422
    assert _ticket(client, cedula="V-20444555", contact_channel="email", contact_value="sin-arroba").status_code == 422
    assert _ticket(client, cedula="V-20444555", contact_channel="email", contact_value="usuario@sinpunto").status_code == 422
    assert _ticket(client, cedula="V-20444555", contact_channel="email", contact_value="ana@correo.ve").status_code == 201


def test_recover_ticket_by_cedula(client):
    code = _ticket(client, cedula="V-20111222").json()["code"]
    found = client.get("/api/v1/queue/tickets", params={"cedula": "20111222"}).json()
    assert [t["code"] for t in found] == [code]
    assert client.get("/api/v1/queue/tickets", params={"cedula": "V-99999999"}).json() == []


def test_operator_flow_proximity_turn_and_close(client):
    headers = _auth(client)
    desk = _desk_id(client, "Taquilla 2")
    mine = _ticket(client, cedula="V-20111222", contact_channel="telegram", contact_value="@demo").json()
    code = mine["code"]

    # Llamar a los 5 de la cola previa: al bajar a ≤3 delante se dispara la alerta de proximidad
    for _ in range(2):
        assert client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers).status_code == 200
        client.post(f"/api/v1/queue/desks/{desk}/attend", headers=headers)
    snap = client.get(f"/api/v1/queue/tickets/{code}").json()
    assert snap["people_ahead"] == 3 and snap["status"] == "next"
    proximity = [n for n in snap["notifications"] if n["kind"] == "proximity"]
    assert len(proximity) == 1 and "Telegram" in proximity[0]["message"]

    for _ in range(3):
        client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers)
        client.post(f"/api/v1/queue/desks/{desk}/attend", headers=headers)
    called = client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers).json()
    assert called["code"] == code and called["status"] == "in_service"
    assert called["desk_name"] == "Taquilla 2"
    assert any(n["kind"] == "turn" and "Taquilla 2" in n["message"] for n in called["notifications"])

    recalled = client.post(f"/api/v1/queue/desks/{desk}/recall", headers=headers).json()
    assert recalled["recall_count"] == 1
    assert client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers).status_code == 409

    done = client.post(f"/api/v1/queue/desks/{desk}/attend", headers=headers).json()
    assert done["status"] == "attended" and done["is_active"] is False
    # Cerrado el turno, la misma cédula puede solicitar otro
    assert _ticket(client, cedula="V-20111222").status_code == 201


def test_absent_cancel_and_citizen_cancel(client):
    headers = _auth(client)
    desk = _desk_id(client, "Taquilla 1")
    client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers)
    absent = client.post(f"/api/v1/queue/desks/{desk}/absent", json={}, headers=headers).json()
    assert absent["status"] == "absent"

    client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers)
    cancelled = client.post(
        f"/api/v1/queue/desks/{desk}/absent", json={"cancel": True}, headers=headers
    ).json()
    assert cancelled["status"] == "cancelled"

    code = _ticket(client, service="C", cedula="V-20999888").json()["code"]
    assert client.post(f"/api/v1/queue/tickets/{code}/cancel").json()["status"] == "cancelled"
    assert client.post(f"/api/v1/queue/tickets/{code}/cancel").status_code == 409


def test_operator_endpoints_require_authentication(client):
    assert client.get("/api/v1/queue/desks").status_code == 401
    assert client.post("/api/v1/queue/desks/1/call-next").status_code == 401


def test_call_next_with_empty_queue_returns_404(client):
    headers = _auth(client)
    desk = _desk_id(client, "Taquilla 4")  # servicio C: 1 turno sembrado
    assert client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers).status_code == 200
    client.post(f"/api/v1/queue/desks/{desk}/attend", headers=headers)
    assert client.post(f"/api/v1/queue/desks/{desk}/call-next", headers=headers).status_code == 404


def test_ticket_linked_to_prevalidation_receipt(client):
    assert _ticket(client, receipt_code="TRM-2026-NOEXISTE").status_code == 422


def test_sse_stream_delivers_current_snapshot(client):
    code = _ticket(client).json()["code"]
    with client.stream(
        "GET", f"/api/v1/queue/tickets/{code}/stream", params={"max_events": 1, "interval": 0.1}
    ) as res:
        assert res.status_code == 200
        assert res.headers["content-type"].startswith("text/event-stream")
        body = "".join(res.iter_text())
    assert body.startswith("event: snapshot")
    payload = json.loads(body.split("data: ", 1)[1].split("\n\n", 1)[0])
    assert payload["code"] == code and payload["people_ahead"] == 5
    assert client.get("/api/v1/queue/tickets/Z-999/stream").status_code == 404
