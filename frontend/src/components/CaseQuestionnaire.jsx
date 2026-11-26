import { useState } from "react";
import {
  CheckCircle2,
  FileText,
  Filter,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { evaluateProcedureCase } from "../api/client.js";

export default function CaseQuestionnaire({ procedure }) {
  const questions = procedure.questions || [];
  const [answers, setAnswers] = useState({});
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const answeredCount = questions.filter((q) => Boolean(answers[q.question_key])).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  function handleSelectOption(questionKey, optionValue) {
    setAnswers((prev) => ({ ...prev, [questionKey]: optionValue }));
    setEvaluation(null);
    setError("");
  }

  function handleReset() {
    setAnswers({});
    setEvaluation(null);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!allAnswered) return;
    try {
      setLoading(true);
      setError("");
      const result = await evaluateProcedureCase(procedure.slug, answers);
      setEvaluation(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Mi Caso Exacto · Cuestionario Condicional
            </h3>
            <p className="text-xs text-slate-600">
              Responde estas {questions.length} preguntas rápidas para descartar
              requisitos que no te aplican.
            </p>
          </div>
        </div>

        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
          {answeredCount} de {questions.length} respondidas
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {questions.map((question, idx) => (
          <div key={question.id} className="space-y-2.5">
            <p className="text-sm font-semibold text-slate-800">
              {idx + 1}. {question.prompt}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {question.options.map((opt) => {
                const isSelected = answers[question.question_key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      handleSelectOption(question.question_key, opt.value)
                    }
                    className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600"
                        : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {error && (
          <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={!allAnswered || loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Filter className="w-4 h-4" />
            {loading
              ? "Calculando requisitos..."
              : "Generar mis requisitos exactos"}
          </button>

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar respuestas
            </button>
          )}
        </div>
      </form>

      {evaluation && (
        <div className="pt-5 border-t border-slate-200 space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Lista depurada: necesitas {evaluation.applicable_count} de{" "}
                {evaluation.total_catalog_requirements} recaudos posibles
              </p>
              <p className="text-xs text-emerald-800">
                Se excluyeron automáticamente{" "}
                {evaluation.total_catalog_requirements -
                  evaluation.applicable_count}{" "}
                documentos que no aplican a tu situación.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white text-emerald-700 border border-emerald-200">
              Versión v{evaluation.version_number}
            </span>
          </div>

          <ul className="space-y-3">
            {evaluation.requirements.map((req, index) => (
              <li
                key={req.id}
                className="rounded-xl border border-slate-200 p-4 flex items-start gap-3 bg-white"
              >
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {req.name}
                    </h4>
                    {req.is_conditional ? (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        Según tu caso: {req.applied_rule_label}
                      </span>
                    ) : (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        Requisito general
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{req.description}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      Formatos: {req.allowed_formats.toUpperCase()} · Máx{" "}
                      {req.max_size_mb} MB
                    </span>
                    {req.interop_doc_code && (
                      <span className="text-emerald-700 font-medium">
                        • Verificable vía Interoperabilidad ({req.interop_doc_code})
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
