import { ArrowRight, Building2 } from "lucide-react";

const INSTITUTION_ACCENTS = {
  SAIME: {
    bar: "from-blue-800 via-blue-700 to-red-600",
    pill: "bg-blue-50 text-blue-800 border-blue-200",
    scope: "Identificación, Migración y Pasaportes",
  },
  SAREN: {
    bar: "from-yellow-400 via-blue-700 to-red-600",
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    scope: "Registros Públicos y Notarías",
  },
  INTT: {
    bar: "from-blue-700 via-blue-600 to-yellow-400",
    pill: "bg-indigo-50 text-indigo-800 border-indigo-200",
    scope: "Licencias y Transporte Terrestre",
  },
  SENIAT: {
    bar: "from-red-800 via-red-700 to-blue-800",
    pill: "bg-rose-50 text-rose-800 border-rose-200",
    scope: "Administración Aduanera y RIF Tributario",
  },
};

export default function InstitutionContainers({
  institutions,
  procedureCounts,
  onSelectInstitution,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Directorio Oficial de Organismos
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            Secciones por Ente Público
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Selecciona una institución para consultar su ventanilla exclusiva de
          trámites.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {institutions.map((inst) => {
          const theme = INSTITUTION_ACCENTS[inst.code] || {
            bar: "from-slate-700 to-slate-900",
            pill: "bg-slate-100 text-slate-700 border-slate-200",
            scope: "Organismo Público Nacional",
          };
          const count = procedureCounts[inst.code] || 0;

          return (
            <article
              key={inst.code}
              onClick={() => onSelectInstitution(inst)}
              className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg hover:border-blue-400 transition flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className={`h-2 w-full bg-gradient-to-r ${theme.bar}`} />

                <div className="p-5 pb-3">
                  {/* Contenedor de Logo Público Oficial */}
                  <div className="h-36 w-full rounded-xl bg-white border border-slate-100 flex items-center justify-center p-3 mb-4 group-hover:scale-[1.02] transition">
                    {inst.logo_url ? (
                      <img
                        src={inst.logo_url}
                        alt={`Logo oficial ${inst.code}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <Building2 className="w-12 h-12 text-slate-400" />
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${theme.pill}`}
                    >
                      {inst.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {count} trámite{count === 1 ? "" : "s"}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                    {inst.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{theme.scope}</p>
                </div>
              </div>

              <div className="px-5 pb-4 pt-2">
                <span className="w-full inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 group-hover:bg-[#0b2249] text-slate-800 group-hover:text-white text-xs font-semibold transition">
                  Entrar a sección {inst.code}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
