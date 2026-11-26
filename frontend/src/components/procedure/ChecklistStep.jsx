import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  FileCheck2,
  FileText,
  FileUp,
  QrCode,
  ShieldCheck,
  Square,
} from "lucide-react";

export default function ChecklistStep({
  evaluation,
  checkedMap,
  uploadsMap,
  uploadErrors,
  uploadingReqId,
  onToggleChecked,
  onUploadFile,
  onBack,
  onGenerateReceipt,
  generating,
  submitError,
}) {
  const requirements = evaluation.requirements || [];
  const readyCount = requirements.filter(
    (r) =>
      r.validated_by_state || Boolean(uploadsMap[r.id]) || Boolean(checkedMap[r.id])
  ).length;
  const progressPct =
    requirements.length > 0
      ? Math.round((readyCount / requirements.length) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Métricas de Cero Duplicidad */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Aplican a tu caso
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">
            {evaluation.applicable_count}
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              de {evaluation.total_catalog_requirements} posibles
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Validados por el Estado
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-700">
            {evaluation.validated_by_state_count}
            <span className="ml-1.5 text-xs font-semibold text-emerald-800">
              exonerados
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-blue-50 ring-1 ring-blue-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
            Debes aportar tú
          </p>
          <p className="mt-1 text-3xl font-extrabold text-gov-900">
            {evaluation.citizen_must_provide_count}
            <span className="ml-1.5 text-xs font-semibold text-blue-800">
              recaudo{evaluation.citizen_must_provide_count === 1 ? "" : "s"}
            </span>
          </p>
        </div>
      </div>

      {evaluation.interop_consulted && (
        <div className="rounded-2xl bg-emerald-950 text-emerald-100 px-5 py-3.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            Expediente interoperable verificado para{" "}
            <strong>{evaluation.citizen_name}</strong> (
            <span className="font-mono">{evaluation.citizen_id_masked}</span>)
          </span>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-emerald-900 text-emerald-300 ring-1 ring-emerald-700">
            {evaluation.interop_source}
          </span>
        </div>
      )}

      {/* Progreso del Checklist */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-5 space-y-2.5">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span className="text-slate-800">Preparación de carpeta para taquilla</span>
          <span className="text-gov-800">
            {readyCount} de {requirements.length} listos ({progressPct}%)
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-linear-to-r from-gov-700 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Ítems del Checklist */}
      <ul className="space-y-3.5">
        {requirements.map((req) => {
          const uploaded = uploadsMap[req.id];
          const isChecked =
            req.validated_by_state ||
            Boolean(uploaded) ||
            Boolean(checkedMap[req.id]);
          const uploadErr = uploadErrors[req.id];

          return (
            <li
              key={req.id}
              className={`rounded-2xl ring-1 p-5 flex items-start gap-4 transition ${
                req.validated_by_state
                  ? "bg-emerald-50/60 ring-emerald-300"
                  : isChecked
                  ? "bg-blue-50/40 ring-blue-300"
                  : "bg-white ring-slate-200"
              }`}
            >
              {req.validated_by_state ? (
                <div
                  title="Exonerado automáticamente por interoperabilidad"
                  className="w-7 h-7 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-xs"
                >
                  ✓
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleChecked(req.id)}
                  className="mt-0.5 text-gov-800 hover:text-gov-950 shrink-0 cursor-pointer"
                  title="Marcar como listo"
                >
                  {isChecked ? (
                    <CheckSquare className="w-6 h-6 text-gov-800" />
                  ) : (
                    <Square className="w-6 h-6 text-slate-400" />
                  )}
                </button>
              )}

              <div className="flex-1 space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900">{req.name}</h4>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {req.validated_by_state ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Validado vía {req.issuing_entity}
                      </span>
                    ) : uploaded ? (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 ring-1 ring-blue-300">
                        Pre-cargado digital
                      </span>
                    ) : isChecked ? (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">
                        Listo en físico
                      </span>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                        Pendiente por reunir
                      </span>
                    )}

                    {req.is_conditional && (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        Caso: {req.applied_rule_label}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-600">{req.description}</p>

                {req.validated_by_state ? (
                  <div className="rounded-xl bg-emerald-100/80 ring-1 ring-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{req.validation_message}</span>
                    <span className="font-mono text-[11px] text-emerald-800">
                      Ref: {req.verification_ref}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <FileText className="w-3.5 h-3.5" />
                      Formatos: {req.allowed_formats.toUpperCase()} · Máx{" "}
                      {req.max_size_mb} MB
                    </span>

                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gov-900/5 hover:bg-gov-900 hover:text-white text-gov-900 ring-1 ring-gov-900/20 text-xs font-semibold transition cursor-pointer">
                      <FileUp className="w-3.5 h-3.5" />
                      {uploadingReqId === req.id
                        ? "Validando firma binaria..."
                        : uploaded
                        ? "Reemplazar documento"
                        : "Subir pre-carga"}
                      <input
                        type="file"
                        accept={req.allowed_formats
                          .split(",")
                          .map((f) => `.${f.trim()}`)
                          .join(",")}
                        onChange={(e) => onUploadFile(req, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {uploaded && (
                  <div className="rounded-xl bg-blue-50 ring-1 ring-blue-200 px-3.5 py-2.5 text-xs text-blue-950 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{uploaded.original_filename}</strong> (
                      {uploaded.size_kb} KB) — Verificado
                    </span>
                    <span className="font-mono text-[11px] text-blue-700">
                      SHA-256: {uploaded.sha256_short}
                    </span>
                  </div>
                )}

                {uploadErr && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 ring-1 ring-rose-200 rounded-xl px-3.5 py-2">
                    {uploadErr}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {submitError && (
        <p className="text-xs font-semibold text-rose-700 bg-rose-50 ring-1 ring-rose-200 rounded-xl px-4 py-3">
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Modificar respuestas
        </button>

        <button
          type="button"
          onClick={onGenerateReceipt}
          disabled={generating}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-bold shadow-md transition cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          {generating
            ? "Firmando comprobante..."
            : "Emitir Comprobante QR y Ruta PDF"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
