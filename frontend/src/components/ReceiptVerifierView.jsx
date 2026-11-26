import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getReceiptPdfUrl, verifyReceiptCode } from "../api/client.js";

const STATUS_BADGES = {
  VALIDATED_BY_STATE: {
    label: "Exonerado · Validado por el Estado",
    cls: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  PRE_UPLOADED: {
    label: "Pre-cargado y validado",
    cls: "bg-blue-100 text-blue-800 border-blue-300",
  },
  CHECKED_READY: {
    label: "Listo en físico",
    cls: "bg-slate-200 text-slate-800 border-slate-300",
  },
  PENDING_AT_COUNTER: {
    label: "Pendiente en taquilla",
    cls: "bg-amber-100 text-amber-800 border-amber-300",
  },
};

export default function ReceiptVerifierView({ initialCode = "" }) {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runVerification(targetCode) {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    try {
      setLoading(true);
      setError("");
      const result = await verifyReceiptCode(clean);
      setReceipt(result);
    } catch (err) {
      setReceipt(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode) {
      setCodeInput(initialCode);
      runVerification(initialCode);
    }
  }, [initialCode]);

  function handleSubmit(e) {
    e.preventDefault();
    runVerification(codeInput);
  }

  return (
    <section className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-[#0b2249] text-white">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Verificador Taquilla · Comprobantes QR
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Ingresa el código único del comprobante (ej.{" "}
              <code className="font-mono bg-slate-100 px-1 rounded">
                TRM-2026-XXXXXX
              </code>
              ) para auditar su firma de integridad y recaudos pre-validados.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Código del comprobante (ej. TRM-2026-A1B2C3)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !codeInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2249] hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? "Verificando..." : "Verificar autenticidad"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-center gap-2.5 text-xs text-rose-800 font-medium">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {receipt && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 overflow-hidden shadow-sm space-y-5">
          <div className="bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              Comprobante Auténtico · Firma HMAC Verificada
            </span>
            <span className="font-mono text-xs bg-emerald-950 px-2.5 py-1 rounded border border-emerald-700">
              {receipt.receipt_code} · {receipt.integrity_hash}
            </span>
          </div>

          <div className="px-6 pb-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold text-blue-800">
                  {receipt.institution_code} — {receipt.institution_name}
                </p>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {receipt.procedure_title} (v{receipt.version_number})
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Ciudadano: <strong>{receipt.citizen_doc_masked}</strong> ·
                  Recaudos listos:{" "}
                  <strong>
                    {receipt.ready_count} de {receipt.total_applicable}
                  </strong>
                </p>
              </div>

              <a
                href={getReceiptPdfUrl(receipt.receipt_code)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b2249] text-white text-xs font-semibold hover:bg-blue-900"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar PDF
              </a>
            </div>

            <ul className="space-y-2.5">
              {receipt.items.map((item) => {
                const badge = STATUS_BADGES[item.status] || {
                  label: item.status,
                  cls: "bg-slate-100 text-slate-700 border-slate-200",
                };
                return (
                  <li
                    key={item.requirement_id}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pl-5">{item.detail}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
