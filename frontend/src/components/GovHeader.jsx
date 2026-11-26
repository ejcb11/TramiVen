import { useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronDown,
  FileSearch,
  Home,
  LockKeyhole,
  LogOut,
  QrCode,
  ShieldCheck,
  UserCheck,
  UserCircle2,
} from "lucide-react";

import { fetchCitizenInterop } from "../api/client.js";
import CitizenPhoto from "./citizen/CitizenPhoto.jsx";

const DEMO_CITIZENS = [
  { id: "V-18452910", name: "María Rodríguez", photoUrl: "/citizens/v-18452910.svg", tag: "Cédula + RIF + Acta" },
  { id: "V-24891023", name: "Carlos Pérez", photoUrl: "/citizens/v-24891023.svg", tag: "Cédula + Cert. Médico" },
  { id: "V-12304881", name: "Ana Gómez", photoUrl: "/citizens/v-12304881.svg", tag: "Cédula + Título Univ." },
];

const NAV_ITEMS = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "entes", label: "Entes Públicos", icon: Building2 },
  { key: "catalogo", label: "Catálogo", icon: FileSearch },
  { key: "verificar", label: "Verificar QR", icon: QrCode },
  { key: "institucional", label: "Acceso Funcionario", icon: LockKeyhole },
];

function normalizeCitizenDoc(raw) {
  const cleaned = raw.trim().toUpperCase().replace(/\./g, "").replace(/\s+/g, "");
  if (!cleaned) return "";
  if (/^[VEJPG]-\d{5,10}$/.test(cleaned)) return cleaned;
  if (/^\d{5,10}$/.test(cleaned)) return `V-${cleaned}`;
  if (/^[VEJPG]\d{5,10}$/.test(cleaned)) {
    return `${cleaned[0]}-${cleaned.slice(1)}`;
  }
  return "";
}

export default function GovHeader({
  activeTab,
  onNavigate,
  citizenProfile,
  onChangeCitizen,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [docInput, setDocInput] = useState(citizenProfile?.id || "");
  const [inputError, setInputError] = useState("");
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!profileOpen) return undefined;

    function handleOutsideClick(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") setProfileOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  async function handleSaveCustomCitizen(e) {
    e.preventDefault();
    const normalized = normalizeCitizenDoc(docInput);
    if (!normalized) {
      setInputError("Formato inválido. Usa ej. V-18.452.910 o solo números.");
      return;
    }
    setInputError("");
    setDocInput(normalized);

    try {
      const summary = await fetchCitizenInterop(normalized);
      onChangeCitizen({
        id: summary.citizen_id,
        name: summary.full_name,
        photoUrl: summary.photo_url || "/citizens/default.svg",
        tag: `${summary.verified_documents.length} doc(s) validados`,
      });
    } catch {
      const preset = DEMO_CITIZENS.find((c) => c.id === normalized);
      onChangeCitizen(
        preset || {
          id: normalized,
          name: "Ciudadano Identificado",
          photoUrl: "/citizens/default.svg",
          tag: "Consulta activa",
        }
      );
    }
    setProfileOpen(false);
  }

  function handleSelectPreset(citizen) {
    setInputError("");
    setDocInput(citizen.id);
    onChangeCitizen(citizen);
    setProfileOpen(false);
  }

  function handleClearProfile() {
    setInputError("");
    setDocInput("");
    onChangeCitizen(null);
    setProfileOpen(false);
  }

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Cintillo Tricolor Gubernamental */}
      <div className="h-1.5 w-full flex">
        <div className="flex-1 bg-yellow-400" />
        <div className="flex-1 bg-blue-700" />
        <div className="flex-1 bg-red-600" />
      </div>

      {/* Franja Institucional Oficial */}
      <div className="bg-slate-950 text-slate-300 border-b border-slate-800 text-[11px]">
        <div className="max-w-6xl mx-auto px-4 py-1.5 flex items-center justify-between gap-2">
          <span className="font-medium tracking-wide truncate">
            REPÚBLICA BOLIVARIANA DE VENEZUELA · PORTAL ÚNICO DE TRÁMITES PÚBLICOS
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Ventanilla Digital Interoperable
          </span>
        </div>
      </div>

      {/* Cabecera Principal: Logo + Nav Menu + Sector de Perfil */}
      <div className="bg-[#0b2249] text-white border-b border-blue-900/70">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Logo Gubernamental Superior */}
          <button
            type="button"
            onClick={() => onNavigate("inicio")}
            className="flex items-center gap-3 text-left group cursor-pointer"
          >
            <img
              src="/logos/gob-emblem.svg"
              alt="Logo Portal Gubernamental"
              className="w-11 h-11 rounded-xl bg-white/10 p-0.5 shadow-sm group-hover:scale-105 transition"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight leading-none">
                  VEN·TRÁMITES
                </span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950">
                  GOB.VE
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5">
                Gestor Digital de Requisitos y Cero Duplicidad
              </p>
            </div>
          </button>

          {/* Nav Menu Principal */}
          <nav
            aria-label="Navegación principal"
            className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1 overflow-x-auto pt-2 lg:pt-0 border-t border-blue-800/60 lg:border-t-0"
          >
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onNavigate(key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "bg-white text-[#0b2249] shadow-xs"
                      : "text-blue-100 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Sector de Perfil Ciudadano */}
          <div ref={dropdownRef} className="order-2 lg:order-3 relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                citizenProfile
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/25"
                  : "bg-white/10 border-white/20 text-white hover:bg-white/15"
              }`}
            >
              {citizenProfile ? (
                <CitizenPhoto
                  photoUrl={citizenProfile.photoUrl}
                  name={citizenProfile.name}
                  className="w-7 h-7 rounded-lg border border-emerald-300/60"
                />
              ) : (
                <UserCircle2 className="w-4 h-4 text-blue-200 shrink-0" />
              )}
              <div className="text-left leading-tight">
                <p className="text-[10px] text-blue-200 font-normal">
                  Perfil Ciudadano
                </p>
                <p className="font-bold">
                  {citizenProfile ? citizenProfile.id : "Identificarse"}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white text-slate-900 shadow-xl border border-slate-200 p-4 z-40 space-y-3">
                <div className="border-b border-slate-100 pb-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    Sector de Perfil Ciudadano
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ingresa tu cédula para pre-validar recaudos por
                    interoperabilidad estatal.
                  </p>
                </div>

                {citizenProfile && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CitizenPhoto
                        photoUrl={citizenProfile.photoUrl}
                        name={citizenProfile.name}
                        className="w-10 h-12 rounded-lg border border-emerald-300"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-950 truncate">
                          {citizenProfile.name}
                        </p>
                        <p className="text-[11px] text-emerald-700 font-mono">
                          {citizenProfile.id} · {citizenProfile.tag}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearProfile}
                      title="Cerrar sesión ciudadana"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleSaveCustomCitizen} className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={docInput}
                      onChange={(e) => {
                        setDocInput(e.target.value);
                        if (inputError) setInputError("");
                      }}
                      placeholder="Ej: V-18452910"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg bg-[#0b2249] hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Activar
                    </button>
                  </div>
                  {inputError && (
                    <p className="text-[11px] text-rose-600 font-medium">
                      {inputError}
                    </p>
                  )}
                </form>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Perfiles simulados de prueba rápida:
                  </p>
                  {DEMO_CITIZENS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectPreset(c)}
                      className="w-full text-left px-2.5 py-2 rounded-lg border border-slate-100 hover:border-blue-200 hover:bg-blue-50/60 transition flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800">
                        {c.name}{" "}
                        <span className="font-mono text-blue-700">({c.id})</span>
                      </span>
                      <span className="text-[10px] text-slate-500">{c.tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
