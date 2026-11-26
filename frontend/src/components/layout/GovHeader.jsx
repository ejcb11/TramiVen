import {
  Building2,
  FileSearch,
  FolderLock,
  Home,
  LockKeyhole,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import CitizenPhoto from "../citizen/CitizenPhoto.jsx";

const NAV_ITEMS = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "entes", label: "Entes Públicos", icon: Building2 },
  { key: "catalogo", label: "Catálogo", icon: FileSearch },
  { key: "verificar", label: "Verificar QR", icon: QrCode },
  { key: "institucional", label: "Acceso Funcionario", icon: LockKeyhole },
];

function NavButton({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer ${
        active
          ? "bg-white text-gov-900 shadow-sm"
          : "text-blue-100/90 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="w-4 h-4" />
      {item.label}
    </button>
  );
}

export default function GovHeader({ activeTab, onNavigate, citizenProfile, onOpenProfile }) {
  const docCount = citizenProfile?.documents?.length ?? 0;

  return (
    <header className="sticky top-0 z-40">
      <div className="tricolor-bar h-1.5" />

      {/* Franja oficial */}
      <div className="bg-gov-950 text-slate-300 text-[11px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
          <span className="font-medium tracking-wide truncate">
            REPÚBLICA BOLIVARIANA DE VENEZUELA · PORTAL ÚNICO DE TRÁMITES PÚBLICOS
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-emerald-400 font-medium shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            Ventanilla digital interoperable
          </span>
        </div>
      </div>

      {/* Barra principal */}
      <div className="bg-gov-900/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg shadow-gov-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-[4.5rem] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate("inicio")}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <img
                src="/logos/gob-emblem.svg"
                alt="Escudo QR VEN·TRÁMITES"
                className="w-12 h-12 rounded-xl shadow-md group-hover:scale-105 transition"
              />
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-lg tracking-tight">VEN·TRÁMITES</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950">
                    GOB.VE
                  </span>
                </div>
                <p className="hidden sm:block text-xs text-blue-200">
                  Requisitos exactos · Cero duplicidad
                </p>
              </div>
            </button>

            <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <NavButton
                  key={item.key}
                  item={item}
                  active={activeTab === item.key}
                  onClick={() => onNavigate(item.key)}
                />
              ))}
            </nav>

            {/* Acceso a la Carpeta Ciudadana */}
            <button
              type="button"
              onClick={onOpenProfile}
              className={`inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-2xl ring-1 transition cursor-pointer ${
                citizenProfile
                  ? "bg-emerald-500/15 ring-emerald-400/40 hover:bg-emerald-500/25"
                  : "bg-white/10 ring-white/20 hover:bg-white/15"
              }`}
            >
              {citizenProfile ? (
                <CitizenPhoto
                  photoUrl={citizenProfile.photoUrl}
                  name={citizenProfile.name}
                  className="w-9 h-9 rounded-xl ring-2 ring-emerald-300/70"
                />
              ) : (
                <span className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center">
                  <FolderLock className="w-4 h-4" />
                </span>
              )}
              <span className="hidden sm:block text-left leading-tight">
                <span className="block text-[10px] text-blue-200">
                  {citizenProfile
                    ? `${citizenProfile.id} · ${docCount} doc.`
                    : "Carpeta ciudadana"}
                </span>
                <span className="block text-sm font-semibold max-w-[10rem] truncate">
                  {citizenProfile ? citizenProfile.name : "Identificarme"}
                </span>
              </span>
            </button>
          </div>

          {/* Navegación móvil / tablet */}
          <nav
            aria-label="Navegación principal móvil"
            className="lg:hidden flex gap-1 overflow-x-auto scrollbar-none pb-3"
          >
            {NAV_ITEMS.map((item) => (
              <NavButton
                key={item.key}
                item={item}
                active={activeTab === item.key}
                onClick={() => onNavigate(item.key)}
              />
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
