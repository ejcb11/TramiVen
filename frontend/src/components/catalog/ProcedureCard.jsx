import { ArrowRight, Clock, Coins, MonitorSmartphone } from "lucide-react";
import { getInstitutionTheme } from "../institutions/theme.js";

function channelLabel(text = "") {
  const lower = text.toLowerCase();
  if (lower.startsWith("mixto")) return "Mixto";
  if (lower.includes("línea") || lower.includes("linea")) return "En línea";
  return "Presencial";
}

export default function ProcedureCard({ procedure, onSelect }) {
  const { institution } = procedure;
  const theme = getInstitutionTheme(institution.code);

  return (
    <article className="group bg-white rounded-3xl ring-1 ring-slate-200 shadow-sm hover:shadow-xl hover:ring-blue-300 transition-all duration-300 flex flex-col overflow-hidden">
      <div className="p-6 flex-1 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-2xl ring-1 ring-slate-200 bg-white p-1.5 flex items-center justify-center overflow-hidden shrink-0">
              <img src={institution.logo_url} alt="" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${theme.accent}`}>{institution.code}</p>
              <p className="text-xs text-slate-500 truncate">{procedure.category}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
            <MonitorSmartphone className="w-3.5 h-3.5" />
            {channelLabel(procedure.attention_channel)}
          </span>
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-gov-800 transition">
            {procedure.title}
          </h3>
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{procedure.summary}</p>
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              Tiempo
            </dt>
            <dd className="mt-1 font-semibold text-slate-800 line-clamp-2">{procedure.estimated_time}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-slate-500">
              <Coins className="w-3.5 h-3.5" />
              Costo
            </dt>
            <dd className="mt-1 font-semibold text-slate-800 line-clamp-2">{procedure.cost_text}</dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        onClick={() => onSelect(procedure.slug)}
        className="border-t border-slate-100 px-6 py-4 flex items-center justify-between text-sm font-semibold text-gov-900 hover:bg-gov-900 hover:text-white transition cursor-pointer"
      >
        Iniciar trámite
        <ArrowRight className="w-4 h-4 transition group-hover:translate-x-1" />
      </button>
    </article>
  );
}
