import { ShieldCheck } from "lucide-react";

export default function GovFooter({ institutions = [], onNavigate }) {
  return (
    <footer className="mt-20 bg-gov-950 text-slate-400">
      <div className="tricolor-bar h-1" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <img src="/logos/gob-emblem.svg" alt="" className="w-10 h-10 rounded-xl" />
            <span className="text-white font-extrabold text-lg">VEN·TRÁMITES</span>
          </div>
          <p className="text-sm leading-relaxed">
            Fuente única de requisitos de trámites públicos con reglas condicionales,
            interoperabilidad entre entes y comprobantes verificables.
          </p>
        </div>

        <div>
          <h3 className="text-white text-sm font-semibold mb-3">Organismos conectados</h3>
          <ul className="space-y-2 text-sm">
            {institutions.map((inst) => (
              <li key={inst.code}>
                <span className="font-semibold text-slate-200">{inst.code}</span> ·{" "}
                <span className="text-slate-400">{inst.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white text-sm font-semibold mb-3">Accesos rápidos</h3>
          <ul className="space-y-2 text-sm">
            {[
              ["catalogo", "Catálogo de trámites"],
              ["verificar", "Verificar comprobante QR"],
              ["institucional", "Acceso para funcionarios"],
            ].map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => onNavigate(key)}
                  className="hover:text-white transition cursor-pointer"
                >
                  {label}
                </button>
              </li>
            ))}
            <li className="pt-2 border-t border-white/10">
              <a
                href="/diagrams/der-modelo-datos.svg"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 transition"
              >
                📊 Modelo Entidad-Relación (DER)
              </a>
            </li>
            <li>
              <a
                href="/diagrams/flujo-interoperabilidad.svg"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 transition"
              >
                🔄 Flujo de Interoperabilidad API
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>© 2026 VEN·TRÁMITES · Prototipo Hackathon Venezuela Innova</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Datos ciudadanos simulados con fines de demostración
          </span>
        </div>
      </div>
    </footer>
  );
}
