import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  Home,
  Monitor,
  ShieldCheck,
  Ticket,
  UserCog,
  WifiOff,
} from "lucide-react";
import Brand from "../components/layout/Brand.jsx";
import MobileBottomNav from "../components/layout/MobileBottomNav.jsx";
import { usePwaStatus } from "../utils/pwa.js";
import CitizenQueue from "./CitizenQueue.jsx";
import GlobalQueueNotifier from "./GlobalQueueNotifier.jsx";
import OperatorPanel from "./OperatorPanel.jsx";
import PublicBoard from "./PublicBoard.jsx";

const TABS = [
  { key: "ciudadano", hash: "#/", label: "Mi turno", shortLabel: "Mi turno", icon: Ticket },
  { key: "pantalla", hash: "#/pantalla", label: "Sala de espera", shortLabel: "Sala", icon: Monitor },
  { key: "operador", hash: "#/operador", label: "Operador de taquilla", shortLabel: "Taquilla", icon: UserCog },
];

const MOBILE_DOCK_ITEMS = [
  { key: "ciudadano", href: "#/", label: "Mi turno", icon: Ticket },
  { key: "pantalla", href: "#/pantalla", label: "Sala", icon: Monitor },
  { key: "operador", href: "#/operador", label: "Taquilla", icon: UserCog },
  { key: "portal", href: "/", label: "Portal", icon: Home },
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
  const { canInstall, isOffline, promptInstall } = usePwaStatus();

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const isBoard = route === "pantalla";

  return (
    <div className={isBoard ? "min-h-screen bg-gov-950 text-white" : "min-h-screen flex flex-col"}>
      <header className="sticky top-0 z-40">
        <div className="tricolor-bar h-1.5" />

        <div className="bg-gov-950 text-slate-300 text-[10px] sm:text-[11px]">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-1.5 flex items-center justify-between gap-3">
            <span className="font-medium tracking-wide truncate">
              REPÚBLICA BOLIVARIANA DE VENEZUELA · TRAMIVEN — FILA CERO
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-emerald-400 font-medium shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              Turnos digitales en tiempo real
            </span>
          </div>
        </div>

        <div className="bg-gov-900/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6">
            <div className="h-[3.75rem] sm:h-[4.25rem] flex items-center justify-between gap-2.5 lg:gap-5">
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

              <div className="shrink-0 flex items-center gap-2">
                {canInstall && (
                  <button
                    type="button"
                    onClick={promptInstall}
                    title="Instalar TramiVen como App"
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shadow-sm transition cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Instalar</span>
                  </button>
                )}

                <a
                  href="/"
                  aria-label="Volver al Portal TramiVen"
                  title="Volver al Portal TramiVen"
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-semibold text-white bg-white/10 hover:bg-white/15 ring-1 ring-white/20 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-xl whitespace-nowrap transition"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Portal TramiVen</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {isOffline && (
          <div
            role="status"
            className="bg-amber-400 text-slate-950 text-xs font-bold px-4 py-1.5 flex items-center justify-center gap-2"
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Sin conexión · Reconectando automáticamente al volver la señal</span>
          </div>
        )}
      </header>

      <main
        className={
          isBoard
            ? "px-3.5 sm:px-8 py-5 sm:py-6 pb-24 lg:pb-8"
            : "flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-8"
        }
      >
        {route === "ciudadano" && <CitizenQueue />}
        {route === "pantalla" && <PublicBoard />}
        {route === "operador" && <OperatorPanel />}
      </main>

      {!isBoard && (
        <footer className="mt-8 border-t border-slate-200 bg-white pb-20 lg:pb-0">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>© 2026 TramiVen · Módulo Fila Cero de Gestión Digital de Turnos</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Datos ciudadanos simulados · alertas externas simuladas
            </span>
          </div>
        </footer>
      )}

      {/* Monitor global de avisos sonoros y de escritorio */}
      <GlobalQueueNotifier />

      {/* Barra inferior flotante estilo app Android (<1024px) */}
      <MobileBottomNav
        items={MOBILE_DOCK_ITEMS}
        activeKey={route}
        label="Navegación móvil de Fila Cero"
      />
    </div>
  );
}
