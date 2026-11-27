from app.routes.backoffice import router as backoffice_router
from app.routes.prevalidation import router as prevalidation_router
from app.routes.procedures import router as procedures_router
from app.routes.queue import router as queue_router

__all__ = ["procedures_router", "prevalidation_router", "backoffice_router", "queue_router"]
