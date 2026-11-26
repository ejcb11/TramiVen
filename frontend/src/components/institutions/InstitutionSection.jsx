import { ChevronRight, ExternalLink, FileText, Network, ShieldCheck } from "lucide-react";
import ProcedureCard from "../catalog/ProcedureCard.jsx";
import SectionHeading from "../ui/SectionHeading.jsx";
import { getInstitutionTheme } from "./theme.js";

export default function InstitutionSection({ institution, procedures, onBack, onSelectProcedure }) {
  const theme = getInstitutionTheme(institution.code);

  return (
    <section className="space-y-10 animate-fade-up">
      <nav aria-label="Ruta de navegación" className="flex items-center gap-1.5 text-sm text-slate-500">
        <button type="button" onClick={onBack} className="hover:text-gov-900 font-medium cursor-pointer">
          Entes públicos
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="font-semibold text-slate-900">{institution.code}</span>
      </nav>

      {/* Portada institucional */}
      <div className="relative overflow-hidden rounded-[2rem] shadow-xl">
        <div className={`absolute inset-0 bg-linear-to-br ${theme.gradient}`} />
        <div aria-hidden className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full border border-white/15" />
        <div aria-hidden className="absolute -right-8 -bottom-8 w-60 h-60 rounded-full border border-white/15" />

        <div className="relative px-6 py-10 sm:px-10 flex flex-col md:flex-row items-center gap-8 text-white">
          <div className="w-48 h-48 lg:w-56 lg:h-56 rounded-3xl bg-white shadow-2xl ring-4 ring-white/30 p-3 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={institution.logo_url}
              alt={`Logo oficial ${institution.code}`}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex-1 text-center md:text-left space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 ring-1 ring-white/20 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Ventanilla institucional · {institution.code}
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight">
              {institution.name}
            </h1>
            <p className="text-white/85 max-w-2xl">
              {theme.scope}. Consulta fichas técnicas, requisitos exactos según tu caso y
              documentos que ya están validados por interoperabilidad.
            </p>

            <div className="flex flex-wrap justify-center md:justify-start gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15">
                <FileText className="w-3.5 h-3.5" />
                {procedures.length} trámite{procedures.length === 1 ? "" : "s"} habilitado
                {procedures.length === 1 ? "" : "s"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15">
                <Network className="w-3.5 h-3.5" />
                Conectado a interoperabilidad
              </span>
              {institution.website && (
                <a
                  href={institution.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-gov-900 hover:bg-blue-50"
                >
                  Portal oficial
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <SectionHeading
          eyebrow={`Trámites de ${institution.code}`}
          title="Elige el trámite que necesitas"
          description="Cada ficha te guía paso a paso hasta tu comprobante QR."
        />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {procedures.map((proc) => (
            <ProcedureCard key={proc.id} procedure={proc} onSelect={onSelectProcedure} />
          ))}
        </div>
      </div>
    </section>
  );
}
