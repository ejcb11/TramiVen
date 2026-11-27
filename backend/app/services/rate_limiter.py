"""Limitador de tasa en ventana deslizante por IP para mitigar ráfagas y fuerza bruta.

En despliegues multi-réplica (10k+ usuarios concurrentes) este módulo se respalda
con Redis (INCR/EXPIRE o sliding-window Lua) manteniendo la misma interfaz HTTP 429.
"""

from collections import defaultdict, deque
from threading import Lock
import time

from fastapi import HTTPException, Request


class SlidingWindowRateLimiter:
    """Controla el máximo de peticiones por clave (IP + alcance) dentro de una ventana móvil."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])))
                raise HTTPException(
                    status_code=429,
                    detail=(
                        "Demasiadas solicitudes en poco tiempo. "
                        f"Intenta nuevamente en {retry_after} segundos."
                    ),
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


def client_ip_from_request(request: Request) -> str:
    """Extrae la IP del cliente respetando X-Forwarded-For detrás de proxy inverso."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# Instancias compartidas por alcance sensible
login_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)
ticket_rate_limiter = SlidingWindowRateLimiter(max_requests=40, window_seconds=60)


def enforce_login_rate_limit(request: Request) -> None:
    login_rate_limiter.check(f"login:{client_ip_from_request(request)}")


def enforce_ticket_rate_limit(request: Request) -> None:
    ticket_rate_limiter.check(f"ticket:{client_ip_from_request(request)}")
