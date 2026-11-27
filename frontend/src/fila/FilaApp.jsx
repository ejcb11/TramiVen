import { useEffect, useState } from "react";
import { ArrowLeft, Monitor, ShieldCheck, Ticket, UserCog } from "lucide-react";
import Brand from "../components/layout/Brand.jsx";
import CitizenQueue from "./CitizenQueue.jsx";
import OperatorPanel from "./OperatorPanel.jsx";
import PublicBoard from "./PublicBoard.jsx";

const TABS = [
  { key: "ciudadano", hash: "#/", label: "Mi turno", icon: Ticket },
  { key: "pantalla", hash: "#/pantalla", label: "Sala de espera", icon: Monitor },
  { key: "operador", hash: "#/operador", label: "Operador de taquilla", icon: UserCog },
];

function readRoute() {
  const hash = window.location.hash || "#/";
  if (hash.startsWith("#/pantalla")) return "pantalla";
  if (hash.startsWith("#/operador")) return "operador";
  return "ciudadano";
}

function FilaTabLink({ tab, active }) {
  const Icon = tab.icon;
  return (
    <a
      href={tab.hash}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 transition ${
        active
          ? "bg-white text-gov-900 shadow-sm"
          : "text-blue-100/90 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      {tab.label}
    </a>
  );
}

export default function FilaApp() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const isBoard = route === "pantalla";

  return (
    <div className={isBoard ? "min-h-screen bg-gov-950 text-white" : "min-h-screen"}>
      <header className="sticky top-0 z-40">
        <div className="tricolor-bar h-1.5" />

        <div className="bg-gov-950 text-slate-300 text-[11px]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
            <span className="font-medium tracking-wide truncate">
              REPÚBLICA BOLIVARIANA DE VENEZUELA · TRAMIVEN — MÓDULO FILA CERO
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-emerald-400 font-medium shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              Turnos digitales en tiempo real
            </span>
          </div>
        </div>

        <div className="bg-gov-900/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="h-[4.25rem] flex items-center justify-between gap-3 lg:gap-5">
              <a href="#/" className="shrink-0 flex items-center group">
                <Brand
                  badge="FILA CERO"
                  badgeTone="emerald"
                  subtitle="Turnos de atención sin colas físicas"
                  compactAtXl
                />
              </a>

              <nav
                aria-label="Secciones de Fila Cero"
                className="hidden lg:flex items-center gap-0.5 bg-white/[0.06] ring-1 ring-white/10 p-1 rounded-2xl shrink-0"
              >
                {TABS.map((tab) => (
                  <FilaTabLink key={tab.key} tab={tab} active={route === tab.key} />
                ))}
              </nav>

              <a
                href="/"
                className="shrink-0 inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-white bg-white/10 hover:bg-white/15 ring-1 ring-white/20 px-3.5 py-2 rounded-xl whitespace-nowrap transition"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Portal TramiVen</span>
              </a>
            </div>

            <nav
              aria-label="Secciones de Fila Cero móvil"
              className="lg:hidden flex items-center gap-1 overflow-x-auto scrollbar-none border-t border-white/10 py-2"
            >
              {TABS.map((tab) => (
                <FilaTabLink key={tab.key} tab={tab} active={route === tab.key} />
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className={isBoard ? "px-4 sm:px-8 py-6" : "max-w-6xl mx-auto px-4 sm:px-6 py-8"}>
        {route === "ciudadano" && <CitizenQueue />}
        {route === "pantalla" && <PublicBoard />}
        {route === "operador" && <OperatorPanel />}
      </main>

      {!isBoard && (
        <footer className="mt-10 border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>© 2026 TramiVen · Módulo Fila Cero de Gestión Digital de Turnos</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Datos ciudadanos simulados · alertas externas simuladas
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
