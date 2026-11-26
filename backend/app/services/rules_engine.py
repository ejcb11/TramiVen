from dataclasses import dataclass
from typing import Optional

from app.models import ProcedureVersion, Requirement


@dataclass
class EvaluatedRequirementResult:
    """Resultado de evaluar un recaudo frente a las respuestas del ciudadano."""

    requirement: Requirement
    is_conditional: bool
    applied_rule_label: Optional[str]


def evaluate_case_requirements(
    version: ProcedureVersion,
    answers: dict[str, str],
) -> list[EvaluatedRequirementResult]:
    """Valida respuestas del cuestionario y filtra únicamente los recaudos aplicables."""
    option_labels_by_question: dict[str, dict[str, str]] = {}
    for question in version.questions:
        option_labels_by_question[question.question_key] = {
            opt["value"]: opt["label"] for opt in question.options_json
        }

    unknown_keys = set(answers.keys()) - set(option_labels_by_question.keys())
    if unknown_keys:
        joined = ", ".join(sorted(unknown_keys))
        raise ValueError(f"Preguntas desconocidas para este trámite: {joined}")

    for q_key, valid_options in option_labels_by_question.items():
        chosen = answers.get(q_key)
        if not chosen:
            raise ValueError(f"Falta responder la pregunta requerida: '{q_key}'")
        if chosen not in valid_options:
            raise ValueError(
                f"Opción inválida '{chosen}' para la pregunta '{q_key}'"
            )

    results: list[EvaluatedRequirementResult] = []
    for req in version.requirements:
        if not req.condition_key:
            results.append(
                EvaluatedRequirementResult(
                    requirement=req,
                    is_conditional=False,
                    applied_rule_label=None,
                )
            )
            continue

        allowed_values = {
            val.strip()
            for val in (req.condition_value or "").split(",")
            if val.strip()
        }
        chosen_value = answers.get(req.condition_key, "")
        if chosen_value in allowed_values:
            label = option_labels_by_question.get(req.condition_key, {}).get(
                chosen_value, chosen_value
            )
            results.append(
                EvaluatedRequirementResult(
                    requirement=req,
                    is_conditional=True,
                    applied_rule_label=label,
                )
            )

    return results
