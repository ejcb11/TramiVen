import { ArrowUpRight } from "lucide-react";
import { getInstitutionTheme } from "./theme.js";

function InstitutionSkeleton() {
  return (
    <div className="bg-white rounded-3xl ring-1 ring-slate-200 overflow-hidden animate-pulse">
      <div className="aspect-square bg-slate-100" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-16 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}

export default function InstitutionGrid({ institutions, procedureCounts, onSelect, loading }) {
  if (loading && institutions.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <InstitutionSkeleton key={key} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      {institutions.map((inst) => {
        const theme = getInstitutionTheme(inst.code);
        const count = procedureCounts[inst.code] || 0;

        return (
          <button
            key={inst.code}
            type="button"
            onClick={() => onSelect(inst)}
            className="group text-left bg-white rounded-2xl sm:rounded-3xl ring-1 ring-slate-200 shadow-sm overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-blue-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40 cursor-pointer"
          >
            {/* Contenedor adaptable para logo oficial completo sin recortes */}
            <div className="relative h-28 sm:h-48 lg:h-52 w-full overflow-hidden bg-white p-3 sm:p-4 flex items-center justify-center border-b border-slate-100">
              <img
                src={inst.logo_url}
                alt={`Logo oficial ${inst.code}`}
                loading="lazy"
                className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute top-2 right-2 sm:top-3 sm:right-3 text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-slate-900/90 text-white shadow-sm">
                {count} trámite{count === 1 ? "" : "s"}
              </span>
            </div>

            <div className={`h-1.5 bg-linear-to-r ${theme.gradient}`} />

            <div className="p-3.5 sm:p-5 flex-1 flex flex-col gap-2.5 sm:gap-3">
              <div>
                <span className={`inline-flex text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-md ring-1 ${theme.chip}`}>
                  {inst.code}
                </span>
                <h3 className="mt-2 text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                  {inst.name}
                </h3>
                <p className="hidden sm:block mt-1 text-xs text-slate-500">{theme.scope}</p>
              </div>

              <span className="mt-auto inline-flex items-center justify-between rounded-xl bg-slate-50 group-hover:bg-gov-900 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-[11px] sm:text-xs font-semibold text-gov-900 group-hover:text-white transition">
                <span className="truncate">Entrar</span>
                <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
