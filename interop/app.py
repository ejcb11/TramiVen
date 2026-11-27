from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from data import CITIZEN_REGISTRY, lookup_citizen_documents

app = FastAPI(
    title="API Mock de Interoperabilidad Estatal",
    version="0.3.0",
    description="Servicio REST simulado que interconecta SAIME, SENIAT, SAREN, INTT y Registro Civil para evitar duplicidad documental.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Sistema"])
def health_check():
    """Verifica que el microservicio mock de interoperabilidad esté operativo."""
    return {"status": "ok", "service": "interop-mock"}


@app.get("/api/v1/citizens", tags=["Interoperabilidad"])
def list_demo_citizens():
    """Lista los perfiles ciudadanos simulados disponibles para pruebas de evaluación."""
    return [
        {
            "citizen_id": cid,
            "full_name": info["full_name"],
            "photo_url": info.get("photo_url", "/citizens/default.svg"),
            "verified_codes": [d["doc_code"] for d in info["documents"]],
        }
        for cid, info in CITIZEN_REGISTRY.items()
    ]


@app.get(
    "/api/v1/citizens/{citizen_id}/verified-documents",
    tags=["Interoperabilidad"],
)
def get_verified_documents(citizen_id: str):
    """Devuelve los recaudos ya emitidos y validados por entes del Estado para un ciudadano."""
    try:
        return lookup_citizen_documents(citizen_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
