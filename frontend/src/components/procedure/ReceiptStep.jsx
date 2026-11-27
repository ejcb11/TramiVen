import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { getReceiptPdfUrl } from "../../api/client.js";

export default function ReceiptStep({ receipt, onBackToChecklist, onOpenVerifier }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard?.writeText(receipt.receipt_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="rounded-3xl bg-white ring-2 ring-gov-900 shadow-xl overflow-hidden">
        <div className="tricolor-bar h-1.5" />
        <div className="bg-gov-900 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-blue-200">
                Pase de Atención Pre-validado
              </p>
              <h3 className="text-lg font-extrabold">
                Comprobante Oficial · {receipt.receipt_code}
              </h3>
            </div>
          </div>
          <span className="font-mono text-xs bg-white/15 px-3 py-1 rounded-lg">
            Firma HMAC: {receipt.integrity_hash}
          </span>
        </div>

        <div className="p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-8">
          {/* Bloque QR grande */}
          <div className="p-4 rounded-3xl bg-slate-50 ring-1 ring-slate-200 flex flex-col items-center shrink-0">
            <img
              src={receipt.qr_data_url}
              alt={`Código QR ${receipt.receipt_code}`}
              className="w-44 h-44 object-contain"
            />
            <span className="mt-2 font-mono text-xs font-bold text-gov-900">
              {receipt.receipt_code}
            </span>
          </div>

          <div className="flex-1 space-y-5 text-center md:text-left">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                {receipt.institution_code} · Normativa v{receipt.version_number}
              </p>
              <h4 className="text-2xl font-extrabold text-slate-900 mt-1">
                {receipt.procedure_title}
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                Ciudadano: <strong>{receipt.citizen_doc_masked}</strong> ·
                Recaudos listos/validados:{" "}
                <strong className="text-emerald-700">
                  {receipt.ready_count} de {receipt.total_applicable}
                </strong>
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-4 text-left flex items-start gap-3">
              <MapPin className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold text-slate-900">
                  Ruta de Atención ({receipt.attention_channel})
                </p>
                <p className="text-slate-600 mt-0.5">{receipt.offices_info}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <a
                href={getReceiptPdfUrl(receipt.receipt_code)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-bold shadow-md transition"
              >
                <Download className="w-4 h-4" />
                Descargar Resumen en PDF
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl ring-1 ring-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                {copied ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? "¡Código copiado!" : "Copiar código"}
              </button>

              <a
                href={`/fila-cero.html?receipt=${encodeURIComponent(receipt.receipt_code)}`}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-sm font-bold shadow-md transition"
              >
                <Ticket className="w-4 h-4" />
                Pedir turno en taquilla (Fila Cero)
              </a>

              {onOpenVerifier && (
                <button
                  type="button"
                  onClick={() => onOpenVerifier(receipt.receipt_code)}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 text-sm font-semibold cursor-pointer"
                >
                  Simular lectura en taquilla
                  <ExternalLink className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onBackToChecklist}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al checklist de documentos
      </button>
    </div>
  );
}
