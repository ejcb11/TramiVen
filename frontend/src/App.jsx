import { ShieldCheck, FileSearch } from "lucide-react";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <div>
              <h1 className="font-semibold text-base leading-tight">
                Gestor Digital de Trámites Públicos
              </h1>
              <p className="text-xs text-slate-400">
                Fuente única de requisitos e interoperabilidad ciudadana
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            v0.1 · Base
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <FileSearch className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Estructura inicial lista
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Entorno React + Vite + Tailwind CSS configurado. En los próximos
            hitos conectaremos el buscador unificado, motor de reglas
            condicionales, interoperabilidad, checklist QR/PDF y backoffice.
          </p>
        </div>
      </main>
    </div>
  );
}
