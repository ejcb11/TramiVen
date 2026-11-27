import {
  Building2,
  Download,
  FileSearch,
  FolderLock,
  Home,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Ticket,
  WifiOff,
} from "lucide-react";
import CitizenPhoto from "../citizen/CitizenPhoto.jsx";
import Brand from "./Brand.jsx";

const NAV_ITEMS = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "entes", label: "Entes", icon: Building2 },
  { key: "catalogo", label: "Catálogo", icon: FileSearch },
  { key: "verificar", label: "Verificar QR", icon: QrCode },
  { key: "institucional", label: "Funcionarios", icon: LockKeyhole },
];

function NavButton({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
        active
          ? "bg-white text-gov-900 shadow-sm"
          : "text-blue-100/90 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      {item.label}
    </button>
  );
}

export default function GovHeader({
  activeTab,
  onNavigate,
  citizenProfile,
  onOpenProfile,
  canInstall = false,
  isOffline = false,
  onInstallApp,
}) {
  const docCount = citizenProfile?.documents?.length ?? 0;

  return (
    <header className="sticky top-0 z-40">
      <div className="tricolor-bar h-1.5" />

      {/* Franja oficial superior */}
      <div className="bg-gov-950 text-slate-300 text-[10px] sm:text-[11px]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-1.5 flex items-center justify-between gap-3">
          <span className="font-medium tracking-wide truncate">
            REPÚBLICA BOLIVARIANA DE VENEZUELA · TRAMIVEN
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-emerald-400 font-medium shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            Ventanilla digital interoperable
          </span>
        </div>
      </div>

      {/* Barra principal */}
      <div className="bg-gov-900/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg shadow-gov-950/20">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6">
          <div className="h-[3.75rem] sm:h-[4.25rem] flex items-center justify-between gap-2.5 lg:gap-5">
            {/* Marca principal (nunca se comprime ni se solapa) */}
            <button
              type="button"
              onClick={() => onNavigate("inicio")}
              className="shrink-0 flex items-center text-left group cursor-pointer"
            >
              <Brand subtitle="Requisitos exactos · Cero duplicidad" compactAtXl />
            </button>

            {/* Navegación central en escritorio amplio (≥1280px) */}
            <nav
              aria-label="Navegación principal"
              className="hidden xl:flex items-center gap-0.5 bg-white/[0.06] ring-1 ring-white/10 p-1 rounded-2xl shrink-0"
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

            {/* Acciones derechas */}
            <div className="shrink-0 flex items-center gap-1.5 sm:gap-2.5">
              {canInstall && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  title="Instalar TramiVen como App"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shadow-sm transition cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Instalar</span>
                </button>
              )}

              {/* Acceso a Fila Cero en escritorio (en móvil vive en el dock inferior) */}
              <a
                href="/fila-cero.html"
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-[13px] font-extrabold whitespace-nowrap shadow-sm transition"
              >
                <Ticket className="w-4 h-4 shrink-0" />
                <span>Fila Cero</span>
              </a>

              {/* Acceso compacto a Backoffice en móvil/tablet (<1024px) */}
              <button
                type="button"
                onClick={() => onNavigate("institucional")}
                aria-label="Acceso Funcionario"
                title="Acceso Funcionario"
                className={`lg:hidden w-9 h-9 rounded-xl inline-flex items-center justify-center ring-1 transition cursor-pointer ${
                  activeTab === "institucional"
                    ? "bg-white text-gov-900 ring-white shadow-sm"
                    : "bg-white/10 text-blue-100 ring-white/20 hover:bg-white/15"
                }`}
              >
                <LockKeyhole className="w-4 h-4" />
              </button>

              {/* Carpeta Ciudadana */}
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Carpeta ciudadana"
                className={`shrink-0 inline-flex items-center gap-2 p-1 md:pl-1.5 md:pr-3 md:py-1.5 rounded-xl md:rounded-2xl ring-1 transition cursor-pointer ${
                  citizenProfile
                    ? "bg-emerald-500/15 ring-emerald-400/40 hover:bg-emerald-500/25"
                    : "bg-white/10 ring-white/20 hover:bg-white/15"
                }`}
              >
                {citizenProfile ? (
                  <CitizenPhoto
                    photoUrl={citizenProfile.photoUrl}
                    name={citizenProfile.name}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg md:rounded-xl ring-2 ring-emerald-300/70 shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg md:rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
                    <FolderLock className="w-4 h-4" />
                  </span>
                )}
                <span className="hidden md:block text-left leading-tight">
                  <span className="block text-[10px] text-blue-200 whitespace-nowrap">
                    {citizenProfile
                      ? `${citizenProfile.id} · ${docCount} doc.`
                      : "Carpeta ciudadana"}
                  </span>
                  <span className="block text-[13px] font-semibold max-w-[8.5rem] truncate">
                    {citizenProfile ? citizenProfile.name : "Identificarme"}
                  </span>
                </span>
              </button>
            </div>
          </div>

          {/* Segunda fila solo en laptops intermedias (1024px–1279px); en <1024px se usa el dock inferior Android */}
          <nav
            aria-label="Navegación principal compacta"
            className="hidden lg:flex xl:hidden items-center gap-1 overflow-x-auto scrollbar-none border-t border-white/10 py-2"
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

      {/* Aviso discreto cuando se pierde conexión */}
      {isOffline && (
        <div
          role="status"
          className="bg-amber-400 text-slate-950 text-xs font-bold px-4 py-1.5 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Modo sin conexión · Mostrando datos guardados en caché</span>
        </div>
      )}
    </header>
  );
}
