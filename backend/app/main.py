from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routes import (
    backoffice_router,
    prevalidation_router,
    procedures_router,
    queue_router,
)
from seeds.seed_data import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Inicializa tablas y sincroniza seeds base de manera idempotente."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.3.0",
    description=(
        "Fuente única y dinámica de requisitos para trámites públicos (TramiVen) "
        "integrada con Fila Cero: gestión digital de turnos de atención ciudadana."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Aplica cabeceras defensivas OWASP en todas las respuestas de la API."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
    )
    return response

app.include_router(procedures_router)
app.include_router(prevalidation_router)
app.include_router(backoffice_router)
app.include_router(queue_router)


@app.get("/health", tags=["Sistema"])
def health_check():
    """Verifica que el servicio backend esté operativo."""
    return {"status": "ok", "service": "backend"}
