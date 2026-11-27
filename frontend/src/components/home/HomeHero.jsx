import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  FileUp,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SUGGESTIONS = ["Pasaporte", "Cédula", "RIF", "Licencia", "Título universitario"];

export default function HomeHero({ onSearch, stats }) {
  const [text, setText] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(text);
  }

  const statItems = [
    { value: stats.institutions, label: "Entes conectados" },
    { value: stats.procedures, label: "Trámites disponibles" },
    { value: 10, label: "Documentos interoperables" },
    { value: 0, label: "Copias duplicadas" },
  ];

  return (
    <section className="relative overflow-hidden rounded-3xl sm:rounded-[2rem] bg-gov-900 text-white shadow-2xl shadow-gov-900/20">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(59,130,246,0.40),transparent_45%),radial-gradient(circle_at_88%_85%,rgba(250,204,21,0.20),transparent_40%)]"
      />
      <div aria-hidden className="absolute -right-32 -top-32 w-[28rem] h-[28rem] rounded-full border border-white/10" />
      <div aria-hidden className="absolute -right-12 -top-12 w-72 h-72 rounded-full border border-white/10" />

      <div className="relative grid lg:grid-cols-12 gap-8 lg:gap-10 px-5 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-16">
        <div className="lg:col-span-7 space-y-5 sm:space-y-7">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 ring-1 ring-white/15 text-[11px] sm:text-xs font-medium text-blue-100">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
            Fuente única de verdad para trámites públicos
          </span>

          <h1 className="text-[1.85rem] sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
            Tus trámites, <span className="text-yellow-300">sin vueltas</span> ni papeles repetidos.
          </h1>

          <p className="text-sm sm:text-lg text-blue-100/90 max-w-xl">
            Conoce los requisitos exactos de tu caso, deja que el Estado valide lo que ya
            tiene y llega a la taquilla con tu comprobante QR.
          </p>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-2 bg-white rounded-2xl p-2 shadow-xl max-w-2xl"
          >
            <label className="flex-1 flex items-center gap-3 px-3">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <span className="sr-only">Buscar trámite</span>
              <input
                type="text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="¿Qué trámite necesitas? Ej. pasaporte, RIF, licencia…"
                className="w-full py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base"
              />
            </label>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold transition cursor-pointer"
            >
              Buscar
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-blue-200">Más buscados:</span>
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSearch(suggestion)}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/15 transition cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Ilustración: comprobante de ejemplo */}
        <div className="hidden lg:flex lg:col-span-5 items-center justify-center">
          <div className="relative w-full max-w-sm">
            <div className="absolute -top-5 -left-6 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-lg rotate-[-4deg]">
              <ShieldCheck className="w-4 h-4" />
              Cero duplicidad
            </div>

            <div className="rotate-2 rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden">
              <div className="tricolor-bar h-1.5" />
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      Comprobante de pre-validación
                    </p>
                    <p className="font-extrabold text-lg">Licencia para conducir</p>
                    <p className="font-mono text-xs text-slate-500">TRM-2026-8F3A1C</p>
                  </div>
                  <div className="w-16 h-16 rounded-xl bg-gov-900 text-white flex items-center justify-center shrink-0">
                    <QrCode className="w-9 h-9" />
                  </div>
                </div>

                <ul className="space-y-2.5 text-sm">
                  {[
                    { label: "Cédula de identidad", note: "Validada por SAIME", icon: BadgeCheck, tone: "text-emerald-600" },
                    { label: "Certificado médico vial", note: "Validado por INTT", icon: BadgeCheck, tone: "text-emerald-600" },
                    { label: "Licencia anterior", note: "Pre-cargada · PDF", icon: FileUp, tone: "text-blue-600" },
                  ].map(({ label, note, icon: Icon, tone }) => (
                    <li key={label} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                      <Icon className={`w-5 h-5 shrink-0 ${tone}`} />
                      <div className="leading-tight">
                        <p className="font-semibold">{label}</p>
                        <p className="text-xs text-slate-500">{note}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-full bg-emerald-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <dl className="relative grid grid-cols-2 md:grid-cols-4 border-t border-white/10 bg-white/5">
        {statItems.map((item, idx) => (
          <div
            key={item.label}
            className={`px-4 py-3.5 sm:px-6 sm:py-5 text-center border-white/10 ${
              idx % 2 === 0 ? "border-r" : ""
            } ${idx >= 2 ? "border-t md:border-t-0" : ""} ${
              idx < 3 ? "md:border-r" : "md:border-r-0"
            }`}
          >
            <dt className="text-[11px] sm:text-xs text-blue-200">{item.label}</dt>
            <dd className="text-xl sm:text-2xl font-extrabold mt-0.5">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
