import pytest

from app.services.rate_limiter import login_rate_limiter, ticket_rate_limiter
from tests.test_backoffice import client  # noqa: F401


@pytest.fixture(autouse=True)
def _clean_rate_limiters():
    login_rate_limiter.reset()
    ticket_rate_limiter.reset()
    yield
    login_rate_limiter.reset()
    ticket_rate_limiter.reset()


def test_security_headers_are_present_on_api_responses(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "camera=()" in res.headers.get("permissions-policy", "")


def test_login_rate_limiter_blocks_brute_force_with_429(client, monkeypatch):
    monkeypatch.setattr(login_rate_limiter, "max_requests", 3)
    headers = {"X-Forwarded-For": "198.51.100.10"}

    for _ in range(3):
        res = client.post(
            "/api/v1/backoffice/login",
            json={"username": "admin_saime", "password": "wrong"},
            headers=headers,
        )
        assert res.status_code == 401

    blocked = client.post(
        "/api/v1/backoffice/login",
        json={"username": "admin_saime", "password": "wrong"},
        headers=headers,
    )
    assert blocked.status_code == 429
    assert int(blocked.headers.get("retry-after", "0")) >= 1


def test_ticket_rate_limiter_blocks_burst_spam_with_429(client, monkeypatch):
    monkeypatch.setattr(ticket_rate_limiter, "max_requests", 2)
    headers = {"X-Forwarded-For": "198.51.100.20"}

    for idx in range(2):
        res = client.post(
            "/api/v1/queue/tickets",
            json={
                "service_code": "A",
                "cedula": f"V-2900000{idx}",
                "full_name": "Usuario Prueba",
            },
            headers=headers,
        )
        assert res.status_code == 201

    blocked = client.post(
        "/api/v1/queue/tickets",
        json={
            "service_code": "A",
            "cedula": "V-29000009",
            "full_name": "Usuario Spam",
        },
        headers=headers,
    )
    assert blocked.status_code == 429
    assert "Demasiadas solicitudes" in blocked.json()["detail"]
