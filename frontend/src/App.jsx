import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  LockKeyhole,
  Search,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import {
  fetchCatalogMeta,
  fetchProcedureDetail,
  fetchProcedures,
} from "./api/client.js";
import GovHeader from "./components/GovHeader.jsx";
import InstitutionContainers from "./components/InstitutionContainers.jsx";
import InstitutionSectionView from "./components/InstitutionSectionView.jsx";
import ProcedureCard from "./components/ProcedureCard.jsx";
import ProcedureDetailView from "./components/ProcedureDetailView.jsx";
import ReceiptVerifierView from "./components/ReceiptVerifierView.jsx";

export default function App() {
  const initialVerifyCode =
    new URLSearchParams(window.location.search).get("verify") || "";
  const [activeTab, setActiveTab] = useState(
    initialVerifyCode ? "verificar" : "inicio"
  );
  const [verifyCodeParam, setVerifyCodeParam] = useState(initialVerifyCode);
  const [citizenProfile, setCitizenProfile] = useState(() => {
    try {
      const saved = localStorage.getItem("citizen_profile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [query, setQuery] = useState("");
  const [selectedInstitutionCode, setSelectedInstitutionCode] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [meta, setMeta] = useState({ institutions: [], categories: [] });
  const [allProcedures, setAllProcedures] = useState([]);
  const [procedures, setProcedures] = useState([]);

  const [activeInstitutionSection, setActiveInstitutionSection] = useState(null);
  const [selectedProcedure, setSelectedProcedure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCounter, setReloadCounter] = useState(0);

  function handleCitizenChange(profile) {
    setCitizenProfile(profile);
    try {
      if (profile) {
        localStorage.setItem("citizen_profile", JSON.stringify(profile));
      } else {
        localStorage.removeItem("citizen_profile");
      }
    } catch {
      /* Ignorar restricciones de almacenamiento del navegador */
    }
  }

  function handleNavigate(tabKey) {
    setActiveTab(tabKey);
    setSelectedProcedure(null);
    setActiveInstitutionSection(null);
    if (tabKey !== "verificar") {
      setVerifyCodeParam("");
    }
  }

  function handleOpenInstitutionSection(institution) {
    setActiveTab("entes");
    setSelectedProcedure(null);
    setActiveInstitutionSection(institution);
  }

  useEffect(() => {
    Promise.all([fetchCatalogMeta(), fetchProcedures()])
      .then(([metaData, allProcs]) => {
        setMeta(metaData);
        setAllProcedures(allProcs);
      })
      .catch(() => {
        /* Manejado por el estado general de error */
      });
  }, [reloadCounter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const timer = setTimeout(() => {
      fetchProcedures({
        q: query,
        institution: selectedInstitutionCode,
        category: selectedCategory,
      })
        .then((data) => {
          if (active) setProcedures(data);
        })
        .catch((err) => {
          if (active) {
            setError(
              err.message ||
                "No se pudo conectar con el backend en http://localhost:8000"
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 160);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, selectedInstitutionCode, selectedCategory, reloadCounter]);

  const procedureCounts = useMemo(() => {
    const counts = {};
    for (const proc of allProcedures) {
      const code = proc.institution?.code;
      if (code) counts[code] = (counts[code] || 0) + 1;
    }
    return counts;
  }, [allProcedures]);

  const sectionProcedures = useMemo(() => {
    if (!activeInstitutionSection) return [];
    return allProcedures.filter(
      (p) => p.institution?.code === activeInstitutionSection.code
    );
  }, [allProcedures, activeInstitutionSection]);

  async function handleSelectProcedure(slug) {
    try {
      setError("");
      const detail = await fetchProcedureDetail(slug);
      setSelectedProcedure(detail);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    }
  }

  function clearFilters() {
    setQuery("");
    setSelectedInstitutionCode("");
    setSelectedCategory("");
  }

  const hasFilters = Boolean(
    query || selectedInstitutionCode || selectedCategory
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/80">
      <GovHeader
        activeTab={activeTab}
        onNavigate={handleNavigate}
        citizenProfile={citizenProfile}
        onChangeCitizen={handleCitizenChange}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex flex-wrap items-center justify-between gap-3 text-rose-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Error de conexión con la API</p>
                <p className="text-rose-700 mt-0.5">
                  {error}. Verifica que el backend esté activo con{" "}
                  <code className="px-1.5 py-0.5 rounded bg-rose-100 font-mono text-xs">
                    .venv/bin/uvicorn app.main:app --reload --port 8000
                  </code>
                  .
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReloadCounter((c) => c + 1)}
              className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
            >
              Reintentar conexión
            </button>
          </div>
        )}

        {/* Banner activo cuando el ciudadano se identifica en el Sector de Perfil */}
        {citizenProfile && !selectedProcedure && (
          <div className="rounded-2xl bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <UserCheck className="w-5 h-5 text-emerald-300 shrink-0" />
              <span>
                Sesión ciudadana activa: <strong>{citizenProfile.name}</strong> (
                <span className="font-mono">{citizenProfile.id}</span>) — lista
                para pre-validación e interoperabilidad automática.
              </span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-800 text-emerald-200 border border-emerald-600">
              {citizenProfile.tag}
            </span>
          </div>
        )}

        {/* Vista 1: Detalle de un trámite */}
        {selectedProcedure ? (
          <ProcedureDetailView
            procedure={selectedProcedure}
            citizenProfile={citizenProfile}
            onChangeCitizen={handleCitizenChange}
            onBack={() => setSelectedProcedure(null)}
          />
        ) : activeTab === "verificar" ? (
          /* Vista QR: Verificador de Comprobantes de Pre-validación */
          <ReceiptVerifierView initialCode={verifyCodeParam} />
        ) : activeTab === "institucional" ? (
          /* Vista 2: Acceso Funcionario (Backoffice en Hito V) */
          <section className="bg-white rounded-2xl border border-slate-200 p-8 max-w-xl mx-auto text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#0b2249] text-white flex items-center justify-center mx-auto">
              <LockKeyhole className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Portal Institucional de Funcionarios (Backoffice)
            </h2>
            <p className="text-sm text-slate-600">
              Módulo reservado para funcionarios autorizados de SAIME, SENIAT,
              SAREN e INTT para crear, actualizar y versionar requisitos con
              trazabilidad. Se conectará en el Hito de Backoffice.
            </p>
          </section>
        ) : activeInstitutionSection ? (
          /* Vista 3: Sección dedicada de un ente (SAIME, SAREN, INTT, SENIAT) */
          <InstitutionSectionView
            institution={activeInstitutionSection}
            procedures={sectionProcedures}
            onBack={() => setActiveInstitutionSection(null)}
            onSelectProcedure={handleSelectProcedure}
          />
        ) : activeTab === "entes" ? (
          /* Vista 4: Directorio completo de Entes Públicos */
          <InstitutionContainers
            institutions={meta.institutions}
            procedureCounts={procedureCounts}
            onSelectInstitution={handleOpenInstitutionSection}
          />
        ) : (
          /* Vista 5: Inicio Gubernamental o Catálogo Unificado */
          <>
            {activeTab === "inicio" && (
              <section className="rounded-3xl bg-gradient-to-br from-[#0b2249] via-[#10316b] to-slate-900 text-white p-6 sm:p-8 shadow-md space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-100">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  Fuente Única de Verdad · Cero Duplicidad Documental
                </div>

                <div className="max-w-3xl space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Consulta tus requisitos exactos antes de ir a taquilla
                  </h2>
                  <p className="text-sm text-blue-100/90">
                    Selecciona el organismo público o usa el buscador inteligente
                    para responder un breve cuestionario condicional y conocer
                    exactamente qué recaudos debes consignar.
                  </p>
                </div>

                <div className="relative max-w-2xl">
                  <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar trámite o ente (ej. pasaporte, cédula, RIF, título, licencia)..."
                    className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm shadow-sm"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Contenedores Oficiales con Logos en Inicio (cuando no hay búsqueda activa) */}
            {activeTab === "inicio" && !hasFilters && (
              <InstitutionContainers
                institutions={meta.institutions}
                procedureCounts={procedureCounts}
                onSelectInstitution={handleOpenInstitutionSection}
              />
            )}

            {/* Bloque del Catálogo Unificado y Filtros */}
            <section className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Catálogo Unificado de Trámites
                    </h3>
                    <p className="text-xs text-slate-500">
                      Filtra rápidamente por organismo público o categoría de
                      servicio.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {loading
                      ? "Actualizando..."
                      : `${procedures.length} trámite${
                          procedures.length === 1 ? "" : "s"
                        } encontrado${procedures.length === 1 ? "" : "s"}`}
                  </span>
                </div>

                {activeTab === "catalogo" && (
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Palabra clave, institución o categoría..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 mr-1">
                    Ente:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedInstitutionCode("")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      selectedInstitutionCode === ""
                        ? "bg-[#0b2249] text-white border-[#0b2249]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Todos
                  </button>
                  {meta.institutions.map((inst) => (
                    <button
                      key={inst.code}
                      type="button"
                      onClick={() =>
                        setSelectedInstitutionCode(
                          selectedInstitutionCode === inst.code ? "" : inst.code
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        selectedInstitutionCode === inst.code
                          ? "bg-blue-700 text-white border-blue-700"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {inst.code}
                    </button>
                  ))}

                  <span className="text-xs font-semibold text-slate-500 ml-2 mr-1">
                    Categoría:
                  </span>
                  {meta.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(
                          selectedCategory === cat ? "" : cat
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="ml-auto text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              </div>

              {!loading && procedures.length === 0 && !error ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                  <p className="font-semibold text-slate-800">
                    No encontramos trámites con esos criterios
                  </p>
                  <p className="text-sm text-slate-500">
                    Intenta otra búsqueda o limpia los filtros activos.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {procedures.map((proc) => (
                    <ProcedureCard
                      key={proc.id}
                      procedure={proc}
                      onSelect={handleSelectProcedure}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs mt-12">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-wrap items-center justify-between gap-3">
          <span>
            © 2026 VEN·TRÁMITES · Prototipo de Interoperabilidad y Fuente Única de
            Requisitos
          </span>
          <span className="text-slate-500">
            SAIME · SENIAT · SAREN · INTT
          </span>
        </div>
      </footer>
    </div>
  );
}
