import { ArrowLeft, ChevronRight, ExternalLink, ShieldCheck } from "lucide-react";
import ProcedureCard from "./ProcedureCard.jsx";

export default function InstitutionSectionView({
  institution,
  procedures,
  onBack,
  onSelectProcedure,
}) {
  return (
    <section className="space-y-6">
      {/* Migas de pan / Redirección clara */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-blue-700 font-medium cursor-pointer"
          >
            Entes Públicos
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-bold text-slate-900">{institution.code}</span>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a todos los entes
        </button>
      </div>

      {/* Cabecera Oficial de la Sección del Ente */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="h-2 w-full flex">
          <div className="flex-1 bg-yellow-400" />
          <div className="flex-1 bg-blue-700" />
          <div className="flex-1 bg-red-600" />
        </div>

        <div className="p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-32 h-32 rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-center shrink-0 shadow-2xs">
            <img
              src={institution.logo_url}
              alt={institution.code}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Ventanilla Institucional · {institution.code}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {institution.name}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Consulta las fichas técnicas estandarizadas, requisitos exactos según
              tu caso y validaciones de interoperabilidad disponibles para{" "}
              <strong>{institution.code}</strong>.
            </p>
          </div>

          {institution.website && (
            <a
              href={institution.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
            >
              Portal web oficial
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Trámites exclusivos del ente */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          Trámites habilitados en {institution.code} ({procedures.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {procedures.map((proc) => (
            <ProcedureCard
              key={proc.id}
              procedure={proc}
              onSelect={onSelectProcedure}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
