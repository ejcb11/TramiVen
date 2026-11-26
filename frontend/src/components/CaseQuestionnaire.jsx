import { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileCheck2,
  FileText,
  Filter,
  Network,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { evaluateProcedureCase } from "../api/client.js";

const QUICK_TEST_IDS = [
  { id: "V-18452910", label: "V-18452910 (María)" },
  { id: "V-24891023", label: "V-24891023 (Carlos)" },
  { id: "V-12304881", label: "V-12304881 (Ana)" },
];

export default function CaseQuestionnaire({
  procedure,
  citizenProfile,
  onChangeCitizen,
}) {
  const questions = procedure.questions || [];
  const [answers, setAnswers] = useState({});
  const [citizenIdInput, setCitizenIdInput] = useState(citizenProfile?.id || "");
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setCitizenIdInput(citizenProfile?.id || "");
  }, [citizenProfile]);

  const answeredCount = questions.filter((q) =>
    Boolean(answers[q.question_key])
  ).length;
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
      const result = await evaluateProcedureCase(
        procedure.slug,
        answers,
        citizenIdInput
      );
      setEvaluation(result);

      if (result.interop_consulted && citizenIdInput.trim() && onChangeCitizen) {
        const cleanId = citizenIdInput
          .trim()
          .toUpperCase()
          .replace(/\./g, "")
          .replace(/\s+/g, "");
        let finalId = cleanId;
        if (/^\d+$/.test(cleanId)) {
          finalId = `V-${cleanId}`;
        } else if (/^[VEJPG]\d+$/.test(cleanId)) {
          finalId = `${cleanId[0]}-${cleanId.slice(1)}`;
        }
        if (citizenProfile?.id !== finalId) {
          onChangeCitizen({
            id: finalId,
            name: result.citizen_name || "Ciudadano Identificado",
            tag: `${result.validated_by_state_count} doc(s) validados`,
          });
        }
      }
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
          <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Mi Caso Exacto + Interoperabilidad (Cero Duplicidad)
            </h3>
            <p className="text-xs text-slate-600">
              Responde estas {questions.length} preguntas y vincula tu cédula para
              descartar copias físicas que el Estado ya posee.
            </p>
          </div>
        </div>

        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
          {answeredCount} de {questions.length} respondidas
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bloque de Identificador Ciudadano para Interoperabilidad */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <Network className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-blue-950">
                Verificación Interoperable entre Entes (Opcional · Recomendado)
              </p>
              <p className="text-xs text-blue-800/90">
                Si ya te identificaste arriba en tu Perfil Ciudadano o ingresas tu
                cédula aquí, consultaremos automáticamente SAIME, SENIAT, SAREN,
                INTT y Registro Civil.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <input
              type="text"
              value={citizenIdInput}
              onChange={(e) => {
                setCitizenIdInput(e.target.value);
                setEvaluation(null);
              }}
              placeholder="Ej: V-18452910 (deja vacío si solo quieres consultar sin cédula)"
              className="flex-1 px-3.5 py-2 rounded-xl border border-blue-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_TEST_IDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCitizenIdInput(item.id);
                    setEvaluation(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    citizenIdInput.toUpperCase() === item.id
                      ? "bg-[#0b2249] text-white border-[#0b2249]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preguntas Condicionales Dinámicas */}
        <div className="space-y-5">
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
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={!allAnswered || loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2249] hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Filter className="w-4 h-4" />
            {loading
              ? "Consultando reglas e interoperabilidad..."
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
          {/* Tablero Resumen de Cero Duplicidad */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                Aplican a tu caso
              </p>
              <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                {evaluation.applicable_count}{" "}
                <span className="text-xs font-normal text-slate-500">
                  de {evaluation.total_catalog_requirements} totales
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-800 uppercase">
                Validados por el Estado
              </p>
              <p className="text-xl font-extrabold text-emerald-700 mt-0.5">
                {evaluation.validated_by_state_count}{" "}
                <span className="text-xs font-normal text-emerald-800">
                  (Cero Duplicidad)
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
              <p className="text-[11px] font-semibold text-blue-800 uppercase">
                Debes consignar tú
              </p>
              <p className="text-xl font-extrabold text-blue-900 mt-0.5">
                {evaluation.citizen_must_provide_count}{" "}
                <span className="text-xs font-normal text-blue-800">
                  recaudo{evaluation.citizen_must_provide_count === 1 ? "" : "s"}
                </span>
              </p>
            </div>
          </div>

          {evaluation.interop_consulted && (
            <div className="rounded-xl bg-emerald-950 text-emerald-100 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                Interoperabilidad verificada para{" "}
                <strong>{evaluation.citizen_name}</strong> (
                <span className="font-mono">{evaluation.citizen_id_masked}</span>)
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-900 text-emerald-300 border border-emerald-700">
                Fuente: {evaluation.interop_source}
              </span>
            </div>
          )}

          <ul className="space-y-3">
            {evaluation.requirements.map((req, index) => (
              <li
                key={req.id}
                className={`rounded-xl border p-4 flex items-start gap-3 transition ${
                  req.validated_by_state
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    req.validated_by_state ? "bg-emerald-600" : "bg-slate-900"
                  }`}
                >
                  {req.validated_by_state ? "✓" : index + 1}
                </div>

                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {req.name}
                    </h4>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {req.validated_by_state ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Validado vía {req.issuing_entity}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Debes aportar este documento
                        </span>
                      )}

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
                  </div>

                  <p className="text-xs text-slate-600">{req.description}</p>

                  {req.validated_by_state ? (
                    <div className="rounded-lg bg-emerald-100/70 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{req.validation_message}</span>
                      <span className="font-mono text-[11px] text-emerald-800">
                        Ref: {req.verification_ref}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        Formatos admitidos: {req.allowed_formats.toUpperCase()} ·
                        Peso máx: {req.max_size_mb} MB
                      </span>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
