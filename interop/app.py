from fastapi import FastAPI

app = FastAPI(
    title="API Mock de Interoperabilidad Estatal",
    version="0.1.0",
    description="Servicio simulado para verificar documentos ya emitidos o validados por entes públicos.",
)


@app.get("/health", tags=["Sistema"])
def health_check():
    """Verifica que el microservicio mock de interoperabilidad esté operativo."""
    return {"status": "ok", "service": "interop-mock"}
