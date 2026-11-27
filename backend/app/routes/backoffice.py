import re
import unicodedata

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.models import (
    ConditionalQuestion,
    Institution,
    OfficialUser,
    Procedure,
    ProcedureVersion,
    Requirement,
)
from app.schemas import (
    BackofficeProcedureDetailOut,
    BackofficeProcedureSummaryOut,
    BackofficeQuestionInOut,
    BackofficeRequirementInOut,
    CreateNewVersionRequest,
    CreateProcedureRequest,
    LoginRequest,
    LoginResponse,
    OfficialProfileOut,
    QuestionOptionOut,
    VersionHistoryItemOut,
)
from app.services import (
    assert_institution_access,
    create_access_token,
    get_current_official,
    verify_password,
)
from app.services.rate_limiter import enforce_login_rate_limit

router = APIRouter(prefix="/api/v1/backoffice", tags=["Backoffice Institucional"])

KNOWN_INTEROP_CODES = [
    {"code": "SAIME_CEDULA_VIGENTE", "label": "SAIME · Cédula de identidad vigente"},
    {"code": "SAIME_CEDULA_PREVIA", "label": "SAIME · Historial de cédula previa"},
    {"code": "SAIME_PASAPORTE_PREVIO", "label": "SAIME · Pasaporte biométrico previo"},
    {"code": "SAIME_GACETA_NAT", "label": "SAIME · Gaceta de naturalización"},
    {"code": "SENIAT_RIF_VIGENTE", "label": "SENIAT · RIF activo y vigente"},
    {"code": "REG_CIVIL_ACTA_NAC", "label": "Registro Civil · Acta de nacimiento"},
    {"code": "SAREN_TITULO_UNIV", "label": "SAREN · Título universitario protocolizado"},
    {"code": "MPPEU_CERT_TITULO", "label": "MPPEU · Certificación de firmas rectorales"},
    {"code": "INTT_CERT_MEDICO_VIAL", "label": "MPPS/INTT · Certificado médico vial"},
    {"code": "INTT_LICENCIA_PREVIA", "label": "INTT · Licencia de conducir previa"},
]


def _slugify(prefix_code: str, raw_text: str) -> str:
    ascii_text = (
        unicodedata.normalize("NFKD", raw_text)
        .encode("ascii", "ignore")
        .decode("ascii")
        .lower()
    )
    slug_body = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    prefix = prefix_code.lower().strip()
    if slug_body.startswith(f"{prefix}-"):
        return slug_body[:115]
    return f"{prefix}-{slug_body}"[:115]


def _to_official_out(user: OfficialUser) -> OfficialProfileOut:
    return OfficialProfileOut(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
        institution_code=user.institution.code if user.institution else None,
        institution_name=user.institution.name if user.institution else None,
    )


def _persist_questions_and_requirements(
    db: Session,
    version_id: int,
    questions: list[BackofficeQuestionInOut],
    requirements: list[BackofficeRequirementInOut],
) -> None:
    for idx, q in enumerate(questions, start=1):
        db.add(
            ConditionalQuestion(
                version_id=version_id,
                question_key=q.question_key.strip(),
                prompt=q.prompt.strip(),
                options_json=[
                    {"value": o.value.strip(), "label": o.label.strip()}
                    for o in q.options
                ],
                display_order=idx,
            )
        )

    for idx, req in enumerate(requirements, start=1):
        db.add(
            Requirement(
                version_id=version_id,
                name=req.name.strip(),
                description=req.description.strip(),
                interop_doc_code=(
                    req.interop_doc_code.strip()
                    if req.interop_doc_code and req.interop_doc_code.strip()
                    else None
                ),
                condition_key=(
                    req.condition_key.strip()
                    if req.condition_key and req.condition_key.strip()
                    else None
                ),
                condition_value=(
                    req.condition_value.strip()
                    if req.condition_value and req.condition_value.strip()
                    else None
                ),
                is_mandatory=req.is_mandatory,
                allowed_formats=req.allowed_formats.strip().lower(),
                max_size_mb=req.max_size_mb,
                display_order=idx,
            )
        )


def _build_backoffice_detail(
    db: Session, proc: Procedure
) -> BackofficeProcedureDetailOut:
    current_v = next((v for v in proc.versions if v.is_current), proc.versions[0])
    user_ids = {v.updated_by for v in proc.versions if v.updated_by is not None}
    usernames_by_id: dict[int, str] = {}
    if user_ids:
        users = db.scalars(
            select(OfficialUser).where(OfficialUser.id.in_(user_ids))
        ).all()
        usernames_by_id = {u.id: u.username for u in users}

    return BackofficeProcedureDetailOut(
        id=proc.id,
        slug=proc.slug,
        institution_code=proc.institution.code,
        institution_name=proc.institution.name,
        title=proc.title,
        category=proc.category,
        summary=proc.summary,
        estimated_time=proc.estimated_time,
        cost_text=proc.cost_text,
        validity_period=proc.validity_period,
        attention_channel=proc.attention_channel,
        offices_info=proc.offices_info,
        is_active=proc.is_active,
        current_version_number=current_v.version_number,
        questions=[
            BackofficeQuestionInOut(
                question_key=q.question_key,
                prompt=q.prompt,
                options=[QuestionOptionOut(**opt) for opt in q.options_json],
            )
            for q in current_v.questions
        ],
        requirements=[
            BackofficeRequirementInOut(
                name=r.name,
                description=r.description,
                interop_doc_code=r.interop_doc_code,
                condition_key=r.condition_key,
                condition_value=r.condition_value,
                is_mandatory=r.is_mandatory,
                allowed_formats=r.allowed_formats,
                max_size_mb=r.max_size_mb,
            )
            for r in current_v.requirements
        ],
        versions_history=[
            VersionHistoryItemOut(
                id=v.id,
                version_number=v.version_number,
                change_notes=v.change_notes,
                is_current=v.is_current,
                updated_by_username=(
                    usernames_by_id.get(v.updated_by) if v.updated_by else "seed-oficial"
                ),
                created_at=v.created_at,
                requirements_count=len(v.requirements),
                questions_count=len(v.questions),
            )
            for v in proc.versions
        ],
    )


@router.post(
    "/login",
    response_model=LoginResponse,
    dependencies=[Depends(enforce_login_rate_limit)],
)
def login_official(payload: LoginRequest, db: Session = Depends(get_db)):
    """Autentica a un funcionario institucional y emite su token JWT."""
    user = db.scalar(
        select(OfficialUser)
        .options(joinedload(OfficialUser.institution))
        .where(
            OfficialUser.username == payload.username.strip(),
            OfficialUser.is_active.is_(True),
        )
    )
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=401, detail="Usuario o contraseña institucional incorrectos"
        )

    token = create_access_token(user)
    return LoginResponse(access_token=token, official=_to_official_out(user))


@router.get("/me", response_model=OfficialProfileOut)
def get_me(official: OfficialUser = Depends(get_current_official)):
    """Retorna el perfil del funcionario actualmente autenticado."""
    return _to_official_out(official)


@router.get("/interop-codes")
def list_interop_codes(_: OfficialUser = Depends(get_current_official)):
    """Devuelve el catálogo estándar de códigos de documentos interoperables."""
    return KNOWN_INTEROP_CODES


@router.get("/procedures", response_model=list[BackofficeProcedureSummaryOut])
def list_manageable_procedures(
    official: OfficialUser = Depends(get_current_official),
    db: Session = Depends(get_db),
):
    """Lista los trámites administrables según el rol e institución del funcionario."""
    stmt = (
        select(Procedure)
        .join(Procedure.institution)
        .options(
            joinedload(Procedure.institution),
            selectinload(Procedure.versions).selectinload(ProcedureVersion.requirements),
        )
        .order_by(Institution.code, Procedure.title)
    )
    if official.role != "admin":
        stmt = stmt.where(Procedure.institution_id == official.institution_id)

    procedures = db.scalars(stmt).all()
    output: list[BackofficeProcedureSummaryOut] = []
    for p in procedures:
        current_v = next((v for v in p.versions if v.is_current), p.versions[0])
        output.append(
            BackofficeProcedureSummaryOut(
                id=p.id,
                slug=p.slug,
                title=p.title,
                category=p.category,
                is_active=p.is_active,
                institution_code=p.institution.code,
                current_version_number=current_v.version_number,
                requirements_count=len(current_v.requirements),
                updated_at=current_v.created_at,
            )
        )
    return output


@router.get("/procedures/{slug}", response_model=BackofficeProcedureDetailOut)
def get_backoffice_procedure(
    slug: str,
    official: OfficialUser = Depends(get_current_official),
    db: Session = Depends(get_db),
):
    """Obtiene la configuración completa y el historial de versiones de un trámite."""
    proc = db.scalar(
        select(Procedure)
        .options(
            joinedload(Procedure.institution),
            selectinload(Procedure.versions).selectinload(ProcedureVersion.questions),
            selectinload(Procedure.versions).selectinload(ProcedureVersion.requirements),
        )
        .where(Procedure.slug == slug)
    )
    if proc is None:
        raise HTTPException(status_code=404, detail="Trámite no encontrado")

    assert_institution_access(official, proc.institution_id)
    return _build_backoffice_detail(db, proc)


@router.post("/procedures", response_model=BackofficeProcedureDetailOut, status_code=201)
def create_procedure(
    payload: CreateProcedureRequest,
    official: OfficialUser = Depends(get_current_official),
    db: Session = Depends(get_db),
):
    """Crea un nuevo trámite y publica su versión v1 inicial de forma atómica."""
    inst = db.scalar(
        select(Institution).where(
            Institution.code == payload.institution_code.strip().upper()
        )
    )
    if inst is None:
        raise HTTPException(status_code=404, detail="Institución no registrada")

    assert_institution_access(official, inst.id)

    slug = (
        _slugify(inst.code, payload.slug)
        if payload.slug and payload.slug.strip()
        else _slugify(inst.code, payload.title)
    )
    if db.scalar(select(Procedure.id).where(Procedure.slug == slug)) is not None:
        raise HTTPException(
            status_code=409, detail=f"Ya existe un trámite con el identificador '{slug}'"
        )

    proc = Procedure(
        institution_id=inst.id,
        slug=slug,
        title=payload.title.strip(),
        category=payload.category.strip(),
        summary=payload.summary.strip(),
        estimated_time=payload.estimated_time.strip(),
        cost_text=payload.cost_text.strip(),
        validity_period=payload.validity_period.strip(),
        attention_channel=payload.attention_channel.strip(),
        offices_info=payload.offices_info.strip(),
        is_active=True,
    )
    db.add(proc)
    db.flush()

    version = ProcedureVersion(
        procedure_id=proc.id,
        version_number=1,
        change_notes=payload.change_notes.strip(),
        updated_by=official.id,
        is_current=True,
    )
    db.add(version)
    db.flush()

    _persist_questions_and_requirements(
        db, version.id, payload.questions, payload.requirements
    )
    db.commit()

    return get_backoffice_procedure(slug=slug, official=official, db=db)


@router.put("/procedures/{slug}/versions", response_model=BackofficeProcedureDetailOut)
def publish_new_procedure_version(
    slug: str,
    payload: CreateNewVersionRequest,
    official: OfficialUser = Depends(get_current_official),
    db: Session = Depends(get_db),
):
    """Actualiza datos del trámite y genera una nueva versión numerada sin sobrescribir el historial."""
    proc = db.scalar(
        select(Procedure)
        .options(selectinload(Procedure.versions))
        .where(Procedure.slug == slug)
    )
    if proc is None:
        raise HTTPException(status_code=404, detail="Trámite no encontrado")

    assert_institution_access(official, proc.institution_id)

    proc.title = payload.title.strip()
    proc.category = payload.category.strip()
    proc.summary = payload.summary.strip()
    proc.estimated_time = payload.estimated_time.strip()
    proc.cost_text = payload.cost_text.strip()
    proc.validity_period = payload.validity_period.strip()
    proc.attention_channel = payload.attention_channel.strip()
    proc.offices_info = payload.offices_info.strip()
    proc.is_active = payload.is_active

    max_version = max((v.version_number for v in proc.versions), default=0)
    for v in proc.versions:
        v.is_current = False

    new_version = ProcedureVersion(
        procedure_id=proc.id,
        version_number=max_version + 1,
        change_notes=payload.change_notes.strip(),
        updated_by=official.id,
        is_current=True,
    )
    db.add(new_version)
    db.flush()

    _persist_questions_and_requirements(
        db, new_version.id, payload.questions, payload.requirements
    )
    db.commit()
    db.expire_all()

    return get_backoffice_procedure(slug=slug, official=official, db=db)
