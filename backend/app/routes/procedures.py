from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.models import Institution, Procedure, ProcedureVersion
from app.schemas import (
    CatalogMetaOut,
    CitizenInteropSummaryOut,
    EvaluateCaseRequest,
    EvaluateCaseResponse,
    EvaluatedRequirementOut,
    ProcedureDetailOut,
    ProcedureSummaryOut,
    VerifiedDocumentOut,
)
from app.services import (
    InteropLookupResult,
    InteropServiceError,
    evaluate_case_requirements,
    fetch_citizen_interoperability,
)

router = APIRouter(
    prefix="/api/v1", tags=["Catálogo, Reglas Condicionales e Interoperabilidad"]
)


def _load_active_procedure_with_version(
    db: Session, slug: str
) -> tuple[Procedure, ProcedureVersion]:
    """Obtiene un trámite activo junto con su versión vigente, preguntas y recaudos."""
    proc = db.scalar(
        select(Procedure)
        .options(
            joinedload(Procedure.institution),
            selectinload(Procedure.versions).selectinload(ProcedureVersion.questions),
            selectinload(Procedure.versions).selectinload(ProcedureVersion.requirements),
        )
        .where(Procedure.slug == slug, Procedure.is_active.is_(True))
    )
    if proc is None:
        raise HTTPException(status_code=404, detail="Trámite no encontrado")

    current_version = next((v for v in proc.versions if v.is_current), None)
    if current_version is None:
        raise HTTPException(status_code=404, detail="El trámite no tiene versión vigente")

    return proc, current_version


@router.get("/catalog/meta", response_model=CatalogMetaOut)
def get_catalog_meta(db: Session = Depends(get_db)):
    """Devuelve instituciones y categorías activas para poblar filtros del buscador."""
    institutions = db.scalars(select(Institution).order_by(Institution.code)).all()
    categories = db.scalars(
        select(Procedure.category)
        .where(Procedure.is_active.is_(True))
        .distinct()
        .order_by(Procedure.category)
    ).all()
    return CatalogMetaOut(institutions=list(institutions), categories=list(categories))


@router.get("/procedures", response_model=list[ProcedureSummaryOut])
def search_procedures(
    q: Optional[str] = Query(default=None, description="Búsqueda por palabra clave, institución o categoría"),
    institution: Optional[str] = Query(default=None, description="Código de institución (ej. SAIME, SENIAT)"),
    category: Optional[str] = Query(default=None, description="Categoría del trámite"),
    db: Session = Depends(get_db),
):
    """Busca y filtra trámites públicos activos por palabra clave, ente o categoría."""
    stmt = (
        select(Procedure)
        .join(Procedure.institution)
        .options(joinedload(Procedure.institution))
        .where(Procedure.is_active.is_(True))
        .order_by(Institution.code, Procedure.title)
    )

    if institution:
        stmt = stmt.where(Institution.code.ilike(institution.strip()))

    if category:
        stmt = stmt.where(Procedure.category.ilike(category.strip()))

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Procedure.title.ilike(pattern),
                Procedure.summary.ilike(pattern),
                Procedure.category.ilike(pattern),
                Institution.code.ilike(pattern),
                Institution.name.ilike(pattern),
            )
        )

    return list(db.scalars(stmt).all())


@router.get("/procedures/{slug}", response_model=ProcedureDetailOut)
def get_procedure_detail(slug: str, db: Session = Depends(get_db)):
    """Retorna la ficha técnica estandarizada y las preguntas dinámicas del trámite."""
    proc, current_version = _load_active_procedure_with_version(db, slug)

    return ProcedureDetailOut(
        id=proc.id,
        slug=proc.slug,
        title=proc.title,
        category=proc.category,
        summary=proc.summary,
        estimated_time=proc.estimated_time,
        cost_text=proc.cost_text,
        validity_period=proc.validity_period,
        attention_channel=proc.attention_channel,
        institution=proc.institution,
        offices_info=proc.offices_info,
        current_version_number=current_version.version_number,
        updated_at=current_version.created_at,
        questions=current_version.questions,
    )


@router.get(
    "/interop/citizens/{citizen_id}",
    response_model=CitizenInteropSummaryOut,
)
def get_citizen_interoperability_summary(citizen_id: str):
    """Consulta documentos verificados por el Estado para un identificador ciudadano."""
    try:
        interop = fetch_citizen_interoperability(citizen_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except InteropServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return CitizenInteropSummaryOut(
        citizen_id=interop.citizen_id,
        citizen_id_masked=interop.citizen_id_masked,
        full_name=interop.full_name,
        photo_url=interop.photo_url,
        source=interop.source,
        verified_documents=[
            VerifiedDocumentOut(
                doc_code=doc["doc_code"],
                issuing_entity=doc["issuing_entity"],
                verification_ref=doc["verification_ref"],
                message=doc["message"],
            )
            for doc in interop.verified_by_code.values()
        ],
    )


@router.post("/procedures/{slug}/evaluate", response_model=EvaluateCaseResponse)
def evaluate_procedure_case(
    slug: str,
    payload: EvaluateCaseRequest,
    db: Session = Depends(get_db),
):
    """Evalúa reglas condicionales y cruza recaudos contra la API de interoperabilidad."""
    proc, current_version = _load_active_procedure_with_version(db, slug)

    try:
        evaluated = evaluate_case_requirements(current_version, payload.answers)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    interop_result: Optional[InteropLookupResult] = None
    if payload.citizen_id and payload.citizen_id.strip():
        try:
            interop_result = fetch_citizen_interoperability(payload.citizen_id)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except InteropServiceError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    requirements_out: list[EvaluatedRequirementOut] = []
    validated_count = 0

    for item in evaluated:
        req = item.requirement
        matched_doc = (
            interop_result.verified_by_code.get(req.interop_doc_code)
            if (interop_result and req.interop_doc_code)
            else None
        )
        is_validated = matched_doc is not None
        if is_validated:
            validated_count += 1

        requirements_out.append(
            EvaluatedRequirementOut(
                id=req.id,
                name=req.name,
                description=req.description,
                is_mandatory=req.is_mandatory,
                is_conditional=item.is_conditional,
                applied_rule_label=item.applied_rule_label,
                interop_doc_code=req.interop_doc_code,
                allowed_formats=req.allowed_formats,
                max_size_mb=req.max_size_mb,
                validated_by_state=is_validated,
                issuing_entity=matched_doc["issuing_entity"] if matched_doc else None,
                validation_message=matched_doc["message"] if matched_doc else None,
                verification_ref=matched_doc["verification_ref"] if matched_doc else None,
            )
        )

    return EvaluateCaseResponse(
        procedure_slug=proc.slug,
        version_number=current_version.version_number,
        total_catalog_requirements=len(current_version.requirements),
        applicable_count=len(requirements_out),
        interop_consulted=interop_result is not None,
        interop_source=interop_result.source if interop_result else None,
        citizen_id_masked=interop_result.citizen_id_masked if interop_result else None,
        citizen_name=interop_result.full_name if interop_result else None,
        validated_by_state_count=validated_count,
        citizen_must_provide_count=len(requirements_out) - validated_count,
        requirements=requirements_out,
    )
