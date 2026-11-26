import {
  ArrowLeft,
  CalendarCheck,
  Clock,
  Coins,
  ExternalLink,
  MapPin,
  MonitorCheck,
} from "lucide-react";
import CaseQuestionnaire from "./CaseQuestionnaire.jsx";
import InstitutionBadge from "./InstitutionBadge.jsx";

export default function ProcedureDetailView({
  procedure,
  citizenProfile,
  onChangeCitizen,
  onBack,
}) {
  const specs = [
    {
      icon: Clock,
      label: "Tiempo estimado de respuesta",
      value: procedure.estimated_time,
    },
    {
      icon: Coins,
      label: "Costo / Aranceles",
      value: procedure.cost_text,
    },
    {
      icon: CalendarCheck,
      label: "Vigencia del documento",
      value: procedure.validity_period,
    },
    {
      icon: MonitorCheck,
      label: "Canal de atención",
      value: procedure.attention_channel,
    },
  ];

  return (
    <section className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al catálogo unificado
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <InstitutionBadge institution={procedure.institution} />
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                {procedure.category}
              </span>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                Versión v{procedure.current_version_number}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">{procedure.title}</h2>
            <p className="text-sm text-slate-600 max-w-3xl">
              {procedure.institution.name} — {procedure.summary}
            </p>
          </div>

          {procedure.institution.website && (
            <a
              href={procedure.institution.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Portal oficial
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {specs.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3"
            >
              <div className="p-2 rounded-lg bg-white border border-slate-200 text-blue-600">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 p-4 flex items-start gap-3">
          <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-slate-500">Ubicación de oficinas</p>
            <p className="text-sm text-slate-800 mt-0.5">{procedure.offices_info}</p>
          </div>
        </div>
      </div>

      <CaseQuestionnaire
        key={procedure.slug}
        procedure={procedure}
        citizenProfile={citizenProfile}
        onChangeCitizen={onChangeCitizen}
      />
    </section>
  );
}
