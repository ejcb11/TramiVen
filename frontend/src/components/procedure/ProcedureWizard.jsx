import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Coins,
  ExternalLink,
  FileText,
  FolderCheck,
  MapPin,
  MonitorCheck,
  Network,
  QrCode,
  RotateCcw,
} from "lucide-react";
import {
  createPrevalidationReceipt,
  evaluateProcedureCase,
  fetchCitizenInterop,
  uploadRequirementFile,
} from "../../api/client.js";
import {
  DEMO_CITIZENS,
  buildProfileFromSummary,
  normalizeCitizenDoc,
} from "../../utils/citizen.js";
import { getInstitutionTheme } from "../institutions/theme.js";
import CedulaInput from "../ui/CedulaInput.jsx";
import ChecklistStep from "./ChecklistStep.jsx";
import ReceiptStep from "./ReceiptStep.jsx";

const WIZARD_STEPS = [
  { id: 1, label: "Ficha técnica", icon: FileText },
  { id: 2, label: "Mi caso exacto", icon: ClipboardList },
  { id: 3, label: "Cero duplicidad", icon: FolderCheck },
  { id: 4, label: "Comprobante QR", icon: QrCode },
];

export default function ProcedureWizard({
  procedure,
  citizenProfile,
  onChangeCitizen,
  onBack,
  onOpenVerifier,
}) {
  const theme = getInstitutionTheme(procedure.institution.code);
  const questions = procedure.questions || [];

  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState({});
  const [citizenIdInput, setCitizenIdInput] = useState(citizenProfile?.id || "");
  const [evaluation, setEvaluation] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState("");

  const [checkedMap, setCheckedMap] = useState({});
  const [uploadsMap, setUploadsMap] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});
  const [uploadingReqId, setUploadingReqId] = useState(null);

  const [receipt, setReceipt] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    setCitizenIdInput(citizenProfile?.id || "");
  }, [citizenProfile?.id]);

  const answeredCount = questions.filter((q) =>
    Boolean(answers[q.question_key])
  ).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  function selectAnswer(key, val) {
    setAnswers((prev) => ({ ...prev, [key]: val }));
    setEvaluation(null);
    setReceipt(null);
    setEvalError("");
  }

  async function handleEvaluate(event) {
    event.preventDefault();
    if (!allAnswered) return;

    try {
      setEvaluating(true);
      setEvalError("");
      const cleanRaw = citizenIdInput.trim();
      if (cleanRaw && !normalizeCitizenDoc(cleanRaw)) {
        setEvalError("Cédula inválida. Elige V o E e ingresa entre 5 y 9 dígitos numéricos.");
        return;
      }
      const result = await evaluateProcedureCase(
        procedure.slug,
        answers,
        cleanRaw || null
      );
      setEvaluation(result);
      setStep(3);

      if (result.interop_consulted && cleanRaw && onChangeCitizen) {
        const normalized = normalizeCitizenDoc(cleanRaw);
        if (normalized && citizenProfile?.id !== normalized) {
          fetchCitizenInterop(normalized)
            .then((summary) => onChangeCitizen(buildProfileFromSummary(summary)))
            .catch(() => {});
        }
      }
    } catch (err) {
      setEvalError(err.message);
    } finally {
      setEvaluating(false);
    }
  }

  async function handleUploadFile(req, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingReqId(req.id);
    setUploadErrors((prev) => ({ ...prev, [req.id]: "" }));
    setReceipt(null);

    try {
      const uploaded = await uploadRequirementFile(procedure.slug, req.id, file);
      setUploadsMap((prev) => ({ ...prev, [req.id]: uploaded }));
      setCheckedMap((prev) => ({ ...prev, [req.id]: true }));
    } catch (err) {
      setUploadErrors((prev) => ({ ...prev, [req.id]: err.message }));
    } finally {
      setUploadingReqId(null);
    }
  }

  async function handleGenerateReceipt() {
    if (!evaluation) return;
    try {
      setGenerating(true);
      setSubmitError("");
      const checkedIds = Object.entries(checkedMap)
        .filter(([, val]) => Boolean(val))
        .map(([id]) => Number(id));
      const created = await createPrevalidationReceipt(procedure.slug, {
        answers,
        citizen_id: citizenIdInput.trim() || null,
        checked_requirement_ids: checkedIds,
        uploaded_files: Object.values(uploadsMap),
      });
      setReceipt(created);
      setStep(4);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  function canAccessStep(targetId) {
    if (targetId === 1 || targetId === 2) return true;
    if (targetId === 3) return Boolean(evaluation);
    if (targetId === 4) return Boolean(receipt);
    return false;
  }

  const specs = [
    { icon: Clock, label: "Tiempo estimado de respuesta", value: procedure.estimated_time },
    { icon: Coins, label: "Costo / Aranceles", value: procedure.cost_text },
    { icon: CalendarCheck, label: "Vigencia del documento", value: procedure.validity_period },
    { icon: MonitorCheck, label: "Canal de atención", value: procedure.attention_channel },
  ];

  return (
    <section className="space-y-8 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-gov-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al listado de trámites
      </button>

      {/* Cabecera institucional del trámite */}
      <div className="bg-white rounded-3xl ring-1 ring-slate-200 shadow-sm overflow-hidden">
        <div className={`h-2 bg-linear-to-r ${theme.gradient}`} />
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white ring-1 ring-slate-200 p-2 flex items-center justify-center shrink-0">
            <img
              src={procedure.institution.logo_url}
              alt={procedure.institution.code}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md ring-1 ${theme.chip}`}>
                {procedure.institution.code}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {procedure.category}
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                Normativa v{procedure.current_version_number}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {procedure.title}
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl">{procedure.summary}</p>
          </div>

          {procedure.institution.website && (
            <a
              href={procedure.institution.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl ring-1 ring-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
            >
              Sitio oficial
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Barra de Pasos (Stepper Horizontal) */}
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 sm:px-8 py-4">
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {WIZARD_STEPS.map(({ id, label, icon: Icon }) => {
              const active = step === id;
              const unlocked = canAccessStep(id);
              const done = step > id && unlocked;

              return (
                <li key={id}>
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setStep(id)}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-left text-xs font-bold transition ${
                      active
                        ? "bg-gov-900 text-white shadow-sm cursor-pointer"
                        : done
                        ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100 cursor-pointer"
                        : unlocked
                        ? "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 cursor-pointer"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] shrink-0 ${
                        active
                          ? "bg-white/20 text-white"
                          : done
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200/80 text-slate-600"
                      }`}
                    >
                      {done ? "✓" : id}
                    </span>
                    <span className="truncate flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 hidden md:inline shrink-0" />
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Contenido dinámico según el paso activo */}
      {step === 1 && (
        <div className="bg-white rounded-3xl ring-1 ring-slate-200 shadow-sm p-6 sm:p-8 space-y-6 animate-fade-up">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Paso 1 de 4
            </p>
            <h2 className="text-xl font-extrabold text-slate-900 mt-1">
              Ficha Técnica Estandarizada
            </h2>
            <p className="text-sm text-slate-600">
              Revisa las condiciones generales del trámite antes de personalizar tus
              requisitos.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {specs.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 p-4 flex items-start gap-3.5"
              >
                <div className="p-2.5 rounded-xl bg-white ring-1 ring-slate-200 text-gov-800">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">{label}</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl ring-1 ring-slate-200 p-5 flex items-start gap-3.5">
            <MapPin className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Ubicación y sedes de atención
              </p>
              <p className="text-sm font-medium text-slate-800 mt-0.5">
                {procedure.offices_info}
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-bold shadow-md transition cursor-pointer"
            >
              Personalizar Mi Caso Exacto
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <form
          onSubmit={handleEvaluate}
          className="bg-white rounded-3xl ring-1 ring-slate-200 shadow-sm p-6 sm:p-8 space-y-6 animate-fade-up"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Paso 2 de 4
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                Cuestionario Condicional “Mi Caso Exacto”
              </h2>
              <p className="text-sm text-slate-600">
                Responde estas {questions.length} preguntas para descartar recaudos
                que no te corresponden.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700">
              {answeredCount} de {questions.length} respondidas
            </span>
          </div>

          {/* Cédula para cruce de Interoperabilidad */}
          <div className="rounded-2xl bg-blue-50/70 ring-1 ring-blue-200 p-5 space-y-3">
            <div className="flex items-start gap-3">
              <Network className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gov-950">
                  Cruce automático con tu Carpeta Ciudadana (Opcional · Recomendado)
                </p>
                <p className="text-xs text-slate-600">
                  Ingresa tu cédula o elige un perfil de demostración para marcar
                  automáticamente los documentos que el Estado ya posee.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2.5">
              <CedulaInput
                value={citizenIdInput}
                onChange={(nextVal) => {
                  setCitizenIdInput(nextVal);
                  setEvaluation(null);
                  if (evalError) setEvalError("");
                }}
                placeholder="18452910 (opcional)"
                ringClass="ring-blue-300 focus-within:ring-blue-600"
                className="flex-1"
              />
              <div className="flex flex-wrap gap-1.5">
                {DEMO_CITIZENS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCitizenIdInput(c.id);
                      setEvaluation(null);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold ring-1 transition cursor-pointer ${
                      normalizeCitizenDoc(citizenIdInput) === c.id
                        ? "bg-gov-900 text-white ring-gov-900"
                        : "bg-white text-slate-700 ring-slate-200 hover:ring-blue-400"
                    }`}
                  >
                    {c.name.split(" ")[0]} ({c.id})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preguntas dinámicas */}
          <div className="space-y-5">
            {questions.map((q, index) => (
              <div key={q.id} className="space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  {index + 1}. {q.prompt}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.question_key] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => selectAnswer(q.question_key, opt.value)}
                        className={`text-left px-4 py-3.5 rounded-2xl ring-1 text-sm font-semibold transition flex items-center justify-between gap-3 cursor-pointer ${
                          selected
                            ? "bg-gov-900 text-white ring-gov-900 shadow-sm"
                            : "bg-slate-50 text-slate-700 ring-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-yellow-300 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {evalError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 ring-1 ring-rose-200 rounded-xl px-4 py-3">
              {evalError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Ficha técnica
              </button>

              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setEvaluation(null);
                    setReceipt(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Limpiar
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!allAnswered || evaluating}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 disabled:bg-slate-300 text-white text-sm font-bold shadow-md transition cursor-pointer disabled:cursor-not-allowed"
            >
              {evaluating
                ? "Consultando interoperabilidad..."
                : "Ver mis requisitos y Cero Duplicidad"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {step === 3 && evaluation && (
        <ChecklistStep
          evaluation={evaluation}
          checkedMap={checkedMap}
          uploadsMap={uploadsMap}
          uploadErrors={uploadErrors}
          uploadingReqId={uploadingReqId}
          onToggleChecked={(id) => {
            setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
            setReceipt(null);
          }}
          onUploadFile={handleUploadFile}
          onBack={() => setStep(2)}
          onGenerateReceipt={handleGenerateReceipt}
          generating={generating}
          submitError={submitError}
        />
      )}

      {step === 4 && receipt && (
        <ReceiptStep
          receipt={receipt}
          onBackToChecklist={() => setStep(3)}
          onOpenVerifier={onOpenVerifier}
        />
      )}
    </section>
  );
}
