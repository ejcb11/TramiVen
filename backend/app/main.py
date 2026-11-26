from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routes import backoffice_router, prevalidation_router, procedures_router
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
    version="0.2.0",
    description="Fuente única y dinámica de requisitos para trámites públicos.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(procedures_router)
app.include_router(prevalidation_router)
app.include_router(backoffice_router)


@app.get("/health", tags=["Sistema"])
def health_check():
    """Verifica que el servicio backend esté operativo."""
    return {"status": "ok", "service": "backend"}
