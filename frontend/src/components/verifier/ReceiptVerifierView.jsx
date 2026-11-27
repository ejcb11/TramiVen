import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getReceiptPdfUrl, verifyReceiptCode } from "../../api/client.js";
import SectionHeading from "../ui/SectionHeading.jsx";

const STATUS_BADGES = {
  VALIDATED_BY_STATE: {
    label: "Exonerado · Validado por el Estado",
    cls: "bg-emerald-100 text-emerald-800 ring-emerald-300",
  },
  PRE_UPLOADED: {
    label: "Pre-cargado y validado",
    cls: "bg-blue-100 text-blue-800 ring-blue-300",
  },
  CHECKED_READY: {
    label: "Listo en físico",
    cls: "bg-slate-200 text-slate-800 ring-slate-300",
  },
  PENDING_AT_COUNTER: {
    label: "Pendiente en taquilla",
    cls: "bg-amber-100 text-amber-800 ring-amber-300",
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

  return (
    <section className="max-w-3xl mx-auto space-y-8 animate-fade-up">
      <SectionHeading
        center
        eyebrow="Auditoría en Taquilla"
        title="Verificador Oficial de Comprobantes QR"
        description="Valida al instante la autenticidad criptográfica HMAC y los recaudos exonerados de cualquier ciudadano."
      />

      <div className="bg-white rounded-3xl ring-1 ring-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runVerification(codeInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <QrCode className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Ingresa el código (ej. TRM-2026-A1B2C3)"
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-slate-50 ring-1 ring-slate-300 font-mono text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !codeInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gov-900 hover:bg-gov-800 disabled:bg-slate-300 text-white text-sm font-bold cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? "Verificando..." : "Verificar código"}
          </button>
        </form>

        {error && (
          <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4 flex items-center gap-2.5 text-sm text-rose-800 font-medium">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {receipt && (
        <div className="bg-white rounded-3xl ring-2 ring-emerald-500 overflow-hidden shadow-lg space-y-6 animate-fade-up">
          <div className="bg-emerald-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              Comprobante Auténtico · Firma HMAC Válida
            </span>
            <span className="font-mono text-xs bg-emerald-950 px-3 py-1 rounded-lg ring-1 ring-emerald-700">
              {receipt.receipt_code} · {receipt.integrity_hash}
            </span>
          </div>

          <div className="px-6 sm:px-8 pb-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  {receipt.institution_code} — {receipt.institution_name}
                </p>
                <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {receipt.procedure_title} (v{receipt.version_number})
                </h3>
                <p className="text-sm text-slate-600 mt-1">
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
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 text-white text-xs font-bold hover:bg-gov-800"
              >
                <Download className="w-4 h-4" />
                Descargar PDF
              </a>
            </div>

            <ul className="space-y-3">
              {receipt.items.map((item) => {
                const badge = STATUS_BADGES[item.status] || {
                  label: item.status,
                  cls: "bg-slate-100 text-slate-700 ring-slate-200",
                };
                return (
                  <li
                    key={item.requirement_id}
                    className="rounded-2xl ring-1 ring-slate-200 p-4 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ring-1 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pl-6">{item.detail}</p>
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
