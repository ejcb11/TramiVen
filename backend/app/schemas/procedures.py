from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class InstitutionOut(BaseModel):
    """Representación pública de un ente u organismo estatal."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    logo_url: Optional[str] = None
    website: Optional[str] = None


class QuestionOptionOut(BaseModel):
    """Opción seleccionable dentro de una pregunta condicional."""

    value: str
    label: str


class ConditionalQuestionOut(BaseModel):
    """Pregunta dinámica configurada para la versión vigente del trámite."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    question_key: str
    prompt: str
    options: list[QuestionOptionOut] = Field(validation_alias="options_json")
    display_order: int


class ProcedureSummaryOut(BaseModel):
    """Tarjeta resumida de trámite para el buscador y catálogo unificado."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    category: str
    summary: str
    estimated_time: str
    cost_text: str
    validity_period: str
    attention_channel: str
    institution: InstitutionOut


class ProcedureDetailOut(ProcedureSummaryOut):
    """Ficha técnica estandarizada completa de un trámite público + preguntas dinámicas."""

    offices_info: str
    current_version_number: int
    updated_at: datetime
    questions: list[ConditionalQuestionOut] = Field(default_factory=list)


class CatalogMetaOut(BaseModel):
    """Filtros disponibles para el buscador (instituciones y categorías)."""

    institutions: list[InstitutionOut]
    categories: list[str]


class EvaluateCaseRequest(BaseModel):
    """Respuestas del ciudadano al cuestionario condicional + documento opcional para interoperabilidad."""

    answers: dict[str, str]
    citizen_id: Optional[str] = None


class EvaluatedRequirementOut(BaseModel):
    """Recaudo aplicable al caso exacto del ciudadano, enriquecido con estado de interoperabilidad."""

    id: int
    name: str
    description: str
    is_mandatory: bool
    is_conditional: bool
    applied_rule_label: Optional[str] = None
    interop_doc_code: Optional[str] = None
    allowed_formats: str
    max_size_mb: int
    validated_by_state: bool = False
    issuing_entity: Optional[str] = None
    validation_message: Optional[str] = None
    verification_ref: Optional[str] = None


class EvaluateCaseResponse(BaseModel):
    """Lista filtrada de requisitos con cruce de interoperabilidad estatal (Cero Duplicidad)."""

    procedure_slug: str
    version_number: int
    total_catalog_requirements: int
    applicable_count: int
    interop_consulted: bool = False
    interop_source: Optional[str] = None
    citizen_id_masked: Optional[str] = None
    citizen_name: Optional[str] = None
    validated_by_state_count: int = 0
    citizen_must_provide_count: int
    requirements: list[EvaluatedRequirementOut]


class VerifiedDocumentOut(BaseModel):
    """Documento ciudadano previamente validado por un ente estatal."""

    doc_code: str
    issuing_entity: str
    verification_ref: str
    message: str


class CitizenInteropSummaryOut(BaseModel):
    """Resumen de documentos estatales verificados para el Sector de Perfil Ciudadano."""

    citizen_id: str
    citizen_id_masked: str
    full_name: str
    photo_url: Optional[str] = None
    source: str
    verified_documents: list[VerifiedDocumentOut]
