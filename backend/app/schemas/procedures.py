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
    """ Respuestas del ciudadano al cuestionario condicional 'Mi Caso Exacto'."""

    answers: dict[str, str]
    citizen_id: Optional[str] = None


class EvaluatedRequirementOut(BaseModel):
    """Recaudo aplicable al caso exacto del ciudadano."""

    id: int
    name: str
    description: str
    is_mandatory: bool
    is_conditional: bool
    applied_rule_label: Optional[str] = None
    interop_doc_code: Optional[str] = None
    allowed_formats: str
    max_size_mb: int


class EvaluateCaseResponse(BaseModel):
    """Lista filtrada de requisitos aplicables tras evaluar reglas condicionales."""

    procedure_slug: str
    version_number: int
    total_catalog_requirements: int
    applicable_count: int
    requirements: list[EvaluatedRequirementOut]
