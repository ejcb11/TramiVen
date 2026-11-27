import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  createBackofficeProcedure,
  fetchBackofficeInteropCodes,
  fetchBackofficeProcedureDetail,
  fetchBackofficeProcedures,
  publishProcedureVersion,
} from "../../api/client.js";
import BackofficeLogin from "./BackofficeLogin.jsx";

const EDITOR_TABS = [
  { key: "ficha", label: "1. Ficha técnica", icon: FileText },
  { key: "requisitos", label: "2. Requisitos y reglas", icon: ClipboardList },
  { key: "historial", label: "3. Historial de versiones", icon: History },
];

function makeBlankDraft(defaultInstCode) {
  return {
    institution_code: defaultInstCode || "SAIME",
    title: "",
    category: "Identidad",
    summary: "",
    estimated_time: "3 a 5 días hábiles",
    cost_text: "Gratuito",
    validity_period: "5 años",
    attention_channel: "Mixto (En línea + Presencial)",
    offices_info: "Oficinas regionales habilitadas.",
    is_active: true,
    change_notes: "Emisión inicial desde Backoffice Institucional",
    questions: [
      {
        question_key: "modalidad",
        prompt: "¿Cuál es la modalidad de tu solicitud?",
        options: [
          { value: "primera_vez", label: "Primera vez" },
          { value: "renovacion", label: "Renovación" },
        ],
      },
      {
        question_key: "solicitante",
        prompt: "¿Quién realiza el trámite?",
        options: [
          { value: "titular", label: "El titular personalmente" },
          { value: "apoderado", label: "Apoderado legal" },
        ],
      },
    ],
    requirements: [
      {
        name: "Cédula de identidad vigente",
        description: "Documento de identidad del ciudadano.",
        interop_doc_code: "SAIME_CEDULA_VIGENTE",
        condition_key: "",
        condition_value: "",
        is_mandatory: true,
        allowed_formats: "pdf,jpg,png",
        max_size_mb: 5,
      },
    ],
    versions_history: [],
  };
}

export default function BackofficeView({ institutions, onCatalogChanged }) {
  const [session, setSession] = useState(() => {
    try {
      const raw = sessionStorage.getItem("backoffice_session");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [procedures, setProcedures] = useState([]);
  const [interopCodes, setInteropCodes] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editorTab, setEditorTab] = useState("ficha");
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  function handleAuthenticated(newSession) {
    setSession(newSession);
    sessionStorage.setItem("backoffice_session", JSON.stringify(newSession));
  }

  function handleLogout() {
    setSession(null);
    setProcedures([]);
    setDraft(null);
    setSelectedSlug("");
    sessionStorage.removeItem("backoffice_session");
  }

  async function loadListAndCodes(token, preferredSlug = "") {
    try {
      const [list, codes] = await Promise.all([
        fetchBackofficeProcedures(token),
        fetchBackofficeInteropCodes(token),
      ]);
      setProcedures(list);
      setInteropCodes(codes);
      const slugToOpen = preferredSlug || list[0]?.slug || "";
      if (slugToOpen) {
        await openExistingProcedure(token, slugToOpen);
      }
    } catch (err) {
      if (String(err.message).includes("401") || String(err.message).includes("Token")) {
        handleLogout();
      } else {
        setError(err.message);
      }
    }
  }

  useEffect(() => {
    if (session?.access_token) {
      loadListAndCodes(session.access_token);
    }
  }, [session?.access_token]);

  async function openExistingProcedure(token, slug) {
    setIsCreating(false);
    setSelectedSlug(slug);
    setEditorTab("ficha");
    setFeedback("");
    setError("");
    const detail = await fetchBackofficeProcedureDetail(token, slug);
    setDraft({
      ...detail,
      change_notes: "",
      requirements: detail.requirements.map((r) => ({
        ...r,
        interop_doc_code: r.interop_doc_code || "",
        condition_key: r.condition_key || "",
        condition_value: r.condition_value || "",
      })),
    });
  }

  function startNewProcedure() {
    setIsCreating(true);
    setSelectedSlug("");
    setEditorTab("ficha");
    setFeedback("");
    setError("");
    setDraft(makeBlankDraft(session.official.institution_code));
  }

  function updateField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  function updateRequirement(idx, field, value) {
    setDraft((prev) => {
      const next = [...prev.requirements];
      next[idx] = { ...next[idx], [field]: value };
      if (field === "condition_key" && !value) {
        next[idx].condition_value = "";
      }
      return { ...prev, requirements: next };
    });
  }

  function addRequirement() {
    setEditorTab("requisitos");
    setDraft((prev) => ({
      ...prev,
      requirements: [
        ...prev.requirements,
        {
          name: "",
          description: "",
          interop_doc_code: "",
          condition_key: "",
          condition_value: "",
          is_mandatory: true,
          allowed_formats: "pdf,jpg,png",
          max_size_mb: 5,
        },
      ],
    }));
  }

  function removeRequirement(idx) {
    setDraft((prev) => ({
      ...prev,
      requirements: prev.requirements.filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!draft) return;
    try {
      setSaving(true);
      setError("");
      setFeedback("");

      const normalizedReqs = draft.requirements.map((r) => ({
        ...r,
        interop_doc_code: r.interop_doc_code || null,
        condition_key: r.condition_key || null,
        condition_value: r.condition_value || null,
        max_size_mb: Number(r.max_size_mb) || 5,
      }));

      const saved = isCreating
        ? await createBackofficeProcedure(session.access_token, {
            institution_code: draft.institution_code,
            title: draft.title,
            category: draft.category,
            summary: draft.summary,
            estimated_time: draft.estimated_time,
            cost_text: draft.cost_text,
            validity_period: draft.validity_period,
            attention_channel: draft.attention_channel,
            offices_info: draft.offices_info,
            change_notes:
              draft.change_notes || "Creación inicial desde Backoffice",
            questions: draft.questions,
            requirements: normalizedReqs,
          })
        : await publishProcedureVersion(session.access_token, selectedSlug, {
            title: draft.title,
            category: draft.category,
            summary: draft.summary,
            estimated_time: draft.estimated_time,
            cost_text: draft.cost_text,
            validity_period: draft.validity_period,
            attention_channel: draft.attention_channel,
            offices_info: draft.offices_info,
            is_active: draft.is_active,
            change_notes: draft.change_notes,
            questions: draft.questions,
            requirements: normalizedReqs,
          });

      setIsCreating(false);
      await loadListAndCodes(session.access_token, saved.slug);
      setFeedback(
        `Versión v${saved.current_version_number} publicada y sincronizada en vivo con el portal ciudadano.`
      );
      onCatalogChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!session) {
    return <BackofficeLogin onAuthenticated={handleAuthenticated} />;
  }

  const allowedInstitutions =
    session.official.role === "admin"
      ? institutions
      : institutions.filter((i) => i.code === session.official.institution_code);

  return (
    <section className="space-y-6 animate-fade-up">
      {/* Cabecera del Funcionario */}
      <div className="rounded-3xl bg-gov-900 text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-300" />
          </div>
          <div>
            <p className="text-xs text-blue-200">
              Backoffice Institucional ·{" "}
              {session.official.institution_code || "Administración Central"}
            </p>
            <h2 className="text-xl font-extrabold">
              {session.official.full_name}{" "}
              <span className="font-mono text-sm text-blue-200">
                ({session.official.username})
              </span>
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={startNewProcedure}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-emerald-950 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nuevo trámite
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Lista lateral de trámites */}
        <aside className="lg:col-span-4 bg-white rounded-3xl ring-1 ring-slate-200 p-5 space-y-3 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Trámites administrables ({procedures.length})
          </h3>
          <div className="space-y-2">
            {procedures.map((proc) => {
              const active = !isCreating && selectedSlug === proc.slug;
              return (
                <button
                  key={proc.slug}
                  type="button"
                  onClick={() =>
                    openExistingProcedure(session.access_token, proc.slug)
                  }
                  className={`w-full text-left p-3.5 rounded-2xl ring-1 transition cursor-pointer ${
                    active
                      ? "bg-gov-900 text-white ring-gov-900 shadow-sm"
                      : "bg-white text-slate-900 ring-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold mb-1">
                    <span className={active ? "text-yellow-300" : "text-blue-700"}>
                      {proc.institution_code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        active
                          ? "bg-white/15 text-white"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      v{proc.current_version_number} · {proc.requirements_count} req
                    </span>
                  </div>
                  <p className="text-sm font-bold line-clamp-2">{proc.title}</p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Editor organizado en 3 pestañas limpias */}
        <div className="lg:col-span-8">
          {draft && (
            <form
              onSubmit={handleSave}
              className="bg-white rounded-3xl ring-1 ring-slate-200 shadow-sm overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    {isCreating
                      ? "Creación de nuevo trámite (v1)"
                      : `Gestión normativa · Versión vigente v${draft.current_version_number}`}
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {isCreating ? "Registrar nuevo trámite" : draft.title}
                  </h3>
                </div>

                {/* Pestañas internas del Backoffice */}
                <div className="flex flex-wrap gap-2">
                  {EDITOR_TABS.filter(
                    (t) => !(isCreating && t.key === "historial")
                  ).map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setEditorTab(key)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        editorTab === key
                          ? "bg-gov-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {feedback && (
                  <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 p-4 flex items-center gap-2.5 text-xs text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {feedback}
                  </div>
                )}

                {error && (
                  <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4 text-xs text-rose-800 font-semibold">
                    {error}
                  </div>
                )}

                {/* Pestaña 1: Ficha Técnica */}
                {editorTab === "ficha" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {isCreating && (
                      <div>
                        <label className="text-xs font-bold text-slate-700">
                          Institución
                        </label>
                        <select
                          value={draft.institution_code}
                          onChange={(e) =>
                            updateField("institution_code", e.target.value)
                          }
                          className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                        >
                          {allowedInstitutions.map((inst) => (
                            <option key={inst.code} value={inst.code}>
                              {inst.code} — {inst.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className={isCreating ? "" : "sm:col-span-2"}>
                      <label className="text-xs font-bold text-slate-700">
                        Título oficial del trámite
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.title}
                        onChange={(e) => updateField("title", e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Categoría
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.category}
                        onChange={(e) => updateField("category", e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Tiempo estimado de respuesta
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.estimated_time}
                        onChange={(e) =>
                          updateField("estimated_time", e.target.value)
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Costo / Aranceles
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.cost_text}
                        onChange={(e) => updateField("cost_text", e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Vigencia del documento
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.validity_period}
                        onChange={(e) =>
                          updateField("validity_period", e.target.value)
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">
                        Canal de atención
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.attention_channel}
                        onChange={(e) =>
                          updateField("attention_channel", e.target.value)
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">
                        Resumen ciudadano
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={draft.summary}
                        onChange={(e) => updateField("summary", e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">
                        Ubicación de oficinas
                      </label>
                      <input
                        type="text"
                        required
                        value={draft.offices_info}
                        onChange={(e) =>
                          updateField("offices_info", e.target.value)
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Pestaña 2: Requisitos y Reglas */}
                {editorTab === "requisitos" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-900">
                        Recaudos configurados ({draft.requirements.length})
                      </p>
                      <button
                        type="button"
                        onClick={addRequirement}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Añadir requisito
                      </button>
                    </div>

                    <div className="space-y-3">
                      {draft.requirements.map((req, idx) => {
                        const matchedQ = draft.questions.find(
                          (q) => q.question_key === req.condition_key
                        );
                        return (
                          <div
                            key={idx}
                            className="rounded-2xl ring-1 ring-slate-200 bg-slate-50/70 p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-700">
                                Recaudo #{idx + 1}
                              </span>
                              {draft.requirements.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeRequirement(idx)}
                                  className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                                  title="Eliminar recaudo"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <input
                                type="text"
                                required
                                placeholder="Nombre del recaudo"
                                value={req.name}
                                onChange={(e) =>
                                  updateRequirement(idx, "name", e.target.value)
                                }
                                className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-white ring-1 ring-slate-300 text-xs"
                              />
                              <input
                                type="text"
                                required
                                placeholder="Descripción para el ciudadano"
                                value={req.description}
                                onChange={(e) =>
                                  updateRequirement(
                                    idx,
                                    "description",
                                    e.target.value
                                  )
                                }
                                className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-white ring-1 ring-slate-300 text-xs"
                              />

                              <div>
                                <label className="text-[11px] font-semibold text-slate-500">
                                  Código Interoperabilidad
                                </label>
                                <select
                                  value={req.interop_doc_code}
                                  onChange={(e) =>
                                    updateRequirement(
                                      idx,
                                      "interop_doc_code",
                                      e.target.value
                                    )
                                  }
                                  className="w-full mt-1 px-2.5 py-2 rounded-xl bg-white ring-1 ring-slate-300 text-xs"
                                >
                                  <option value="">
                                    Consignación por el ciudadano
                                  </option>
                                  {interopCodes.map((ic) => (
                                    <option key={ic.code} value={ic.code}>
                                      {ic.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[11px] font-semibold text-slate-500">
                                    Pregunta
                                  </label>
                                  <select
                                    value={req.condition_key}
                                    onChange={(e) =>
                                      updateRequirement(
                                        idx,
                                        "condition_key",
                                        e.target.value
                                      )
                                    }
                                    className="w-full mt-1 px-2 py-2 rounded-xl bg-white ring-1 ring-slate-300 text-xs"
                                  >
                                    <option value="">Siempre aplica</option>
                                    {draft.questions.map((q) => (
                                      <option
                                        key={q.question_key}
                                        value={q.question_key}
                                      >
                                        {q.question_key}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="text-[11px] font-semibold text-slate-500">
                                    Respuesta
                                  </label>
                                  <select
                                    disabled={!req.condition_key}
                                    value={req.condition_value}
                                    onChange={(e) =>
                                      updateRequirement(
                                        idx,
                                        "condition_value",
                                        e.target.value
                                      )
                                    }
                                    className="w-full mt-1 px-2 py-2 rounded-xl bg-white disabled:bg-slate-100 ring-1 ring-slate-300 text-xs"
                                  >
                                    <option value="">Elegir...</option>
                                    {matchedQ?.options.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pestaña 3: Historial Auditable de Versiones */}
                {editorTab === "historial" && !isCreating && (
                  <ul className="space-y-2.5">
                    {draft.versions_history.map((ver) => (
                      <li
                        key={ver.id}
                        className="rounded-2xl ring-1 ring-slate-200 p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            Versión v{ver.version_number}
                          </span>
                          {ver.is_current && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              Vigente
                            </span>
                          )}
                          <p className="text-slate-600 mt-1">{ver.change_notes}</p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          Autor: {ver.updated_by_username} ·{" "}
                          {ver.requirements_count} req
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Barra permanente de Publicación de Nueva Versión */}
                {editorTab !== "historial" && (
                  <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-200 p-5 space-y-3">
                    <label className="text-xs font-bold text-amber-950 block">
                      Nota de cambio normativo (Obligatoria para auditoría)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      placeholder="Ej: Actualización según providencia administrativa 2026..."
                      value={draft.change_notes}
                      onChange={(e) => updateField("change_notes", e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-white ring-1 ring-amber-300 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 disabled:bg-slate-300 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {saving
                        ? "Publicando..."
                        : isCreating
                        ? "Crear Trámite (Publicar v1)"
                        : `Publicar Nueva Versión (v${
                            draft.current_version_number + 1
                          })`}
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
