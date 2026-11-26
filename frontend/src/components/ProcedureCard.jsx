import { ArrowRight, Clock, Coins } from "lucide-react";
import InstitutionBadge from "./InstitutionBadge.jsx";

export default function ProcedureCard({ procedure, onSelect }) {
  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <InstitutionBadge institution={procedure.institution} />
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
            {procedure.category}
          </span>
        </div>

        <h3 className="text-base font-semibold text-slate-900 leading-snug mb-2">
          {procedure.title}
        </h3>
        <p className="text-sm text-slate-600 line-clamp-2">{procedure.summary}</p>
      </div>

      <div className="space-y-3 pt-3 border-t border-slate-100">
        <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{procedure.estimated_time}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{procedure.cost_text}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(procedure.slug)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-sm font-medium transition cursor-pointer"
        >
          Ver ficha técnica
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
