import { useState } from "react";
import {
  CheckSquare,
  Copy,
  Download,
  FileCheck2,
  FileText,
  FileUp,
  MapPin,
  QrCode,
  ShieldCheck,
  Square,
} from "lucide-react";
import {
  createPrevalidationReceipt,
  getReceiptPdfUrl,
  uploadRequirementFile,
} from "../api/client.js";

export default function PrevalidationChecklist({
  procedure,
  answers,
  citizenId,
  evaluation,
}) {
  const [checkedMap, setCheckedMap] = useState({});
  const [uploadsMap, setUploadsMap] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});
  const [uploadingReqId, setUploadingReqId] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [copied, setCopied] = useState(false);

  const requirements = evaluation.requirements || [];

  function toggleChecked(reqId) {
    setCheckedMap((prev) => ({ ...prev, [reqId]: !prev[reqId] }));
    setReceipt(null);
  }

  async function handleFileSelect(req, event) {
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

  const readyCount = requirements.filter(
    (r) => r.validated_by_state || Boolean(uploadsMap[r.id]) || Boolean(checkedMap[r.id])
  ).length;

  async function handleGenerateReceipt() {
    try {
      setGenerating(true);
      setSubmitError("");
      const checkedIds = Object.entries(checkedMap)
        .filter(([, val]) => Boolean(val))
        .map(([id]) => Number(id));
      const uploadedFiles = Object.values(uploadsMap);

      const created = await createPrevalidationReceipt(procedure.slug, {
        answers,
        citizen_id: citizenId && citizenId.trim() ? citizenId.trim() : null,
        checked_requirement_ids: checkedIds,
        uploaded_files: uploadedFiles,
      });
      setReceipt(created);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  function handleCopyCode() {
    if (!receipt) return;
    navigator.clipboard?.writeText(receipt.receipt_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const progressPct =
    requirements.length > 0
      ? Math.round((readyCount / requirements.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Barra de Progreso del Checklist */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-700">
            Progreso de tu Checklist de Pre-validación
          </span>
          <span className="text-blue-800">
            {readyCount} de {requirements.length} listos ({progressPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Lista Interactiva con Checkbox + Pre-carga Validada */}
      <ul className="space-y-3">
        {requirements.map((req) => {
          const uploaded = uploadsMap[req.id];
          const isChecked =
            req.validated_by_state || Boolean(uploaded) || Boolean(checkedMap[req.id]);
          const uploadErr = uploadErrors[req.id];

          return (
            <li
              key={req.id}
              className={`rounded-xl border p-4 flex items-start gap-3 transition ${
                req.validated_by_state
                  ? "border-emerald-300 bg-emerald-50/50"
                  : isChecked
                  ? "border-blue-300 bg-blue-50/30"
                  : "border-slate-200 bg-white"
              }`}
            >
              {/* Checkbox interactivo o candado verde por Estado */}
              {req.validated_by_state ? (
                <div
                  title="Exonerado automáticamente por interoperabilidad"
                  className="w-6 h-6 rounded-md bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                >
                  ✓
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleChecked(req.id)}
                  className="mt-0.5 text-blue-700 hover:text-blue-900 shrink-0 cursor-pointer"
                  title="Marcar recaudo como listo"
                >
                  {isChecked ? (
                    <CheckSquare className="w-5 h-5 text-blue-700" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </button>
              )}

              <div className="flex-1 space-y-2">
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
                    ) : uploaded ? (
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
                        Archivo pre-validado
                      </span>
                    ) : isChecked ? (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800">
                        Marcado listo en físico
                      </span>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Por consignar
                      </span>
                    )}

                    {req.is_conditional && (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        Según tu caso: {req.applied_rule_label}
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
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <FileText className="w-3.5 h-3.5" />
                      Formatos: {req.allowed_formats.toUpperCase()} · Peso máx:{" "}
                      {req.max_size_mb} MB
                    </span>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold transition cursor-pointer">
                      <FileUp className="w-3.5 h-3.5" />
                      {uploadingReqId === req.id
                        ? "Validando archivo..."
                        : uploaded
                        ? "Reemplazar archivo"
                        : "Subir pre-carga"}
                      <input
                        type="file"
                        accept={req.allowed_formats
                          .split(",")
                          .map((f) => `.${f.trim()}`)
                          .join(",")}
                        onChange={(e) => handleFileSelect(req, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {uploaded && (
                  <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{uploaded.original_filename}</strong> (
                      {uploaded.size_kb} KB) — Formato y firma binaria válidos
                    </span>
                    <span className="font-mono text-[11px] text-blue-700">
                      SHA-256: {uploaded.sha256_short}
                    </span>
                  </div>
                )}

                {uploadErr && (
                  <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {uploadErr}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {submitError && (
        <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {submitError}
        </p>
      )}

      {/* Botón Generador de Comprobante QR / PDF */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Puedes generar tu comprobante en cualquier momento con tu ruta lista
          para taquilla.
        </p>
        <button
          type="button"
          onClick={handleGenerateReceipt}
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-sm font-bold shadow-xs transition cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          {generating
            ? "Generando QR y PDF..."
            : "Generar Comprobante QR y Ruta PDF"}
        </button>
      </div>

      {/* Tarjeta Oficial de Comprobante Verificable */}
      {receipt && (
        <div className="rounded-2xl border-2 border-[#0b2249] bg-white overflow-hidden shadow-md">
          <div className="bg-[#0b2249] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-sm">
                Comprobante Oficial de Pre-validación Emitido
              </span>
            </div>
            <span className="font-mono text-xs bg-white/15 px-2.5 py-1 rounded-md">
              HMAC: {receipt.integrity_hash}
            </span>
          </div>

          <div className="p-5 flex flex-col md:flex-row items-center md:items-start gap-6">
            <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center shrink-0">
              <img
                src={receipt.qr_data_url}
                alt={`Código QR ${receipt.receipt_code}`}
                className="w-36 h-36 object-contain"
              />
              <span className="text-[11px] font-mono font-bold text-slate-700 mt-1">
                {receipt.receipt_code}
              </span>
            </div>

            <div className="flex-1 space-y-3 text-center md:text-left">
              <div>
                <p className="text-xs font-bold uppercase text-blue-800">
                  {receipt.institution_code} · Versión v{receipt.version_number}
                </p>
                <h4 className="text-lg font-extrabold text-slate-900">
                  {receipt.procedure_title}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ciudadano: <strong>{receipt.citizen_doc_masked}</strong> ·{" "}
                  Recaudos listos/validados:{" "}
                  <strong>
                    {receipt.ready_count} de {receipt.total_applicable}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-left flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700">
                  <p className="font-bold text-slate-900">
                    Ruta de Atención en Taquilla ({receipt.attention_channel}):
                  </p>
                  <p className="mt-0.5">{receipt.offices_info}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
                <a
                  href={getReceiptPdfUrl(receipt.receipt_code)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b2249] hover:bg-blue-900 text-white text-xs font-bold transition"
                >
                  <Download className="w-4 h-4" />
                  Descargar Resumen en PDF
                </a>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? "¡Código copiado!" : "Copiar código para verificar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
