from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, model_validator

from app.schemas.procedures import QuestionOptionOut


class LoginRequest(BaseModel):
    """Credenciales de ingreso al Backoffice Institucional."""

    username: str
    password: str


class OfficialProfileOut(BaseModel):
    """Perfil público del funcionario autenticado."""

    id: int
    username: str
    full_name: str
    role: str
    institution_code: Optional[str] = None
    institution_name: Optional[str] = None


class LoginResponse(BaseModel):
    """Respuesta exitosa de autenticación con JWT."""

    access_token: str
    token_type: str = "bearer"
    official: OfficialProfileOut


class BackofficeQuestionInOut(BaseModel):
    """Definición editable de pregunta dinámica (2 a 4 por versión)."""

    question_key: str = Field(min_length=2, max_length=64)
    prompt: str = Field(min_length=5, max_length=255)
    options: list[QuestionOptionOut] = Field(min_length=2, max_length=6)


class BackofficeRequirementInOut(BaseModel):
    """Definición editable de recaudo general o condicional."""

    name: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=5)
    interop_doc_code: Optional[str] = None
    condition_key: Optional[str] = None
    condition_value: Optional[str] = None
    is_mandatory: bool = True
    allowed_formats: str = "pdf,jpg,png"
    max_size_mb: int = Field(default=5, ge=1, le=25)


def _validate_questions_and_rules(
    questions: list[BackofficeQuestionInOut],
    requirements: list[BackofficeRequirementInOut],
) -> None:
    if not (2 <= len(questions) <= 4):
        raise ValueError("Cada trámite debe definir entre 2 y 4 preguntas dinámicas.")
    if len(requirements) < 1:
        raise ValueError("El trámite debe incluir al menos 1 recaudo.")

    valid_options_by_key: dict[str, set[str]] = {}
    for q in questions:
        key = q.question_key.strip()
        if key in valid_options_by_key:
            raise ValueError(f"Clave de pregunta duplicada: '{key}'")
        valid_options_by_key[key] = {opt.value.strip() for opt in q.options}

    for req in requirements:
        if req.condition_key and req.condition_key.strip():
            ckey = req.condition_key.strip()
            if ckey not in valid_options_by_key:
                raise ValueError(
                    f"El recaudo '{req.name}' referencia una pregunta inexistente: '{ckey}'."
                )
            if not req.condition_value or not req.condition_value.strip():
                raise ValueError(
                    f"El recaudo condicional '{req.name}' debe indicar el valor disparador."
                )
            expected_vals = {
                v.strip() for v in req.condition_value.split(",") if v.strip()
            }
            invalid_vals = expected_vals - valid_options_by_key[ckey]
            if invalid_vals:
                raise ValueError(
                    f"El recaudo '{req.name}' usa valores no definidos en '{ckey}': {', '.join(sorted(invalid_vals))}."
                )


class CreateProcedureRequest(BaseModel):
    """Solicitud para registrar un nuevo trámite público con su versión v1."""

    institution_code: str
    slug: Optional[str] = None
    title: str = Field(min_length=4, max_length=180)
    category: str = Field(min_length=3, max_length=64)
    summary: str = Field(min_length=10)
    estimated_time: str
    cost_text: str
    validity_period: str
    attention_channel: str
    offices_info: str
    change_notes: str = "Emisión inicial desde Backoffice Institucional"
    questions: list[BackofficeQuestionInOut]
    requirements: list[BackofficeRequirementInOut]

    @model_validator(mode="after")
    def check_rule_integrity(self):
        _validate_questions_and_rules(self.questions, self.requirements)
        return self


class CreateNewVersionRequest(BaseModel):
    """Actualización de ficha técnica y publicación inmutable de nueva versión normativa."""

    title: str = Field(min_length=4, max_length=180)
    category: str = Field(min_length=3, max_length=64)
    summary: str = Field(min_length=10)
    estimated_time: str
    cost_text: str
    validity_period: str
    attention_channel: str
    offices_info: str
    is_active: bool = True
    change_notes: str = Field(min_length=4)
    questions: list[BackofficeQuestionInOut]
    requirements: list[BackofficeRequirementInOut]

    @model_validator(mode="after")
    def check_rule_integrity(self):
        _validate_questions_and_rules(self.questions, self.requirements)
        return self


class BackofficeProcedureSummaryOut(BaseModel):
    """Resumen administrativo de trámite en el listado del Backoffice."""

    id: int
    slug: str
    title: str
    category: str
    is_active: bool
    institution_code: str
    current_version_number: int
    requirements_count: int
    updated_at: datetime


class VersionHistoryItemOut(BaseModel):
    """Registro histórico auditable de cada versión publicada de un trámite."""

    id: int
    version_number: int
    change_notes: str
    is_current: bool
    updated_by_username: Optional[str] = None
    created_at: datetime
    requirements_count: int
    questions_count: int


class BackofficeProcedureDetailOut(BaseModel):
    """Detalle completo editable y trazabilidad de versiones para el Backoffice."""

    id: int
    slug: str
    institution_code: str
    institution_name: str
    title: str
    category: str
    summary: str
    estimated_time: str
    cost_text: str
    validity_period: str
    attention_channel: str
    offices_info: str
    is_active: bool
    current_version_number: int
    questions: list[BackofficeQuestionInOut]
    requirements: list[BackofficeRequirementInOut]
    versions_history: list[VersionHistoryItemOut]
