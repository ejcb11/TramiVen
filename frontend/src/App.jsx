import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  FileSearch,
  FolderLock,
  Home,
  QrCode,
  Ticket,
} from "lucide-react";
import {
  fetchCatalogMeta,
  fetchCitizenInterop,
  fetchProcedureDetail,
  fetchProcedures,
} from "./api/client.js";
import BackofficeView from "./components/backoffice/BackofficeView.jsx";
import CatalogSection from "./components/catalog/CatalogSection.jsx";
import ProcedureCard from "./components/catalog/ProcedureCard.jsx";
import CitizenDrawer from "./components/citizen/CitizenDrawer.jsx";
import CitizenPhoto from "./components/citizen/CitizenPhoto.jsx";
import HomeHero from "./components/home/HomeHero.jsx";
import HowItWorks from "./components/home/HowItWorks.jsx";
import InstitutionGrid from "./components/institutions/InstitutionGrid.jsx";
import InstitutionSection from "./components/institutions/InstitutionSection.jsx";
import GovFooter from "./components/layout/GovFooter.jsx";
import GovHeader from "./components/layout/GovHeader.jsx";
import MobileBottomNav from "./components/layout/MobileBottomNav.jsx";
import ProcedureWizard from "./components/procedure/ProcedureWizard.jsx";
import SectionHeading from "./components/ui/SectionHeading.jsx";
import ReceiptVerifierView from "./components/verifier/ReceiptVerifierView.jsx";
import GlobalQueueNotifier from "./fila/GlobalQueueNotifier.jsx";
import { buildProfileFromSummary } from "./utils/citizen.js";
import { usePwaStatus } from "./utils/pwa.js";

const MOBILE_PORTAL_DOCK = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "entes", label: "Entes", icon: Building2 },
  { key: "catalogo", label: "Catálogo", icon: FileSearch },
  { key: "verificar", label: "QR", icon: QrCode },
  { key: "turnos", label: "Turnos", icon: Ticket, href: "/fila-cero.html#/", dot: true },
];

export default function App() {
  const initialVerifyCode =
    new URLSearchParams(window.location.search).get("verify") || "";

  const { canInstall, isOffline, promptInstall } = usePwaStatus();

  const [activeTab, setActiveTab] = useState(
    initialVerifyCode ? "verificar" : "inicio"
  );
  const [verifyCodeParam, setVerifyCodeParam] = useState(initialVerifyCode);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
      /* Ignorar restricciones de almacenamiento */
    }
  }

  // Si había un perfil previo en localStorage incompleto (sin documentos o sin foto), lo sincroniza
  useEffect(() => {
    if (
      citizenProfile?.id &&
      (!Array.isArray(citizenProfile.documents) || !citizenProfile.photoUrl)
    ) {
      fetchCitizenInterop(citizenProfile.id)
        .then((summary) => handleCitizenChange(buildProfileFromSummary(summary)))
        .catch(() => {});
    }
  }, [citizenProfile?.id]);

  useEffect(() => {
    Promise.all([fetchCatalogMeta(), fetchProcedures()])
      .then(([metaData, allProcs]) => {
        setMeta(metaData);
        setAllProcedures(allProcs);
      })
      .catch(() => {});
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
    }, 150);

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

  function handleNavigate(tabKey) {
    setActiveTab(tabKey);
    setSelectedProcedure(null);
    setActiveInstitutionSection(null);
    if (tabKey !== "verificar") {
      setVerifyCodeParam("");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleHeroSearch(searchTerm) {
    setQuery(searchTerm);
    setSelectedInstitutionCode("");
    setSelectedCategory("");
    setSelectedProcedure(null);
    setActiveInstitutionSection(null);
    setActiveTab("catalogo");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenInstitution(institution) {
    setActiveTab("entes");
    setSelectedProcedure(null);
    setActiveInstitutionSection(institution);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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

  function handleOpenVerifierWithCode(code) {
    setVerifyCodeParam(code);
    setSelectedProcedure(null);
    setActiveInstitutionSection(null);
    setActiveTab("verificar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFilters() {
    setQuery("");
    setSelectedInstitutionCode("");
    setSelectedCategory("");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <GovHeader
        activeTab={activeTab}
        onNavigate={handleNavigate}
        citizenProfile={citizenProfile}
        onOpenProfile={() => setDrawerOpen(true)}
        canInstall={canInstall}
        isOffline={isOffline}
        onInstallApp={promptInstall}
      />

      <CitizenDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        profile={citizenProfile}
        onChangeProfile={handleCitizenChange}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-5 sm:pt-10 space-y-10 sm:space-y-14">
        {error && (
          <div className="rounded-2xl ring-1 ring-rose-200 bg-rose-50 p-4 flex flex-wrap items-center justify-between gap-3 text-rose-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Error de conexión con el servidor API</p>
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
              className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
            >
              Reintentar conexión
            </button>
          </div>
        )}

        {/* Asistente paso a paso de un trámite abierto */}
        {selectedProcedure ? (
          <ProcedureWizard
            key={`${selectedProcedure.slug}-v${selectedProcedure.current_version_number}`}
            procedure={selectedProcedure}
            citizenProfile={citizenProfile}
            onChangeCitizen={handleCitizenChange}
            onBack={() => setSelectedProcedure(null)}
            onOpenVerifier={handleOpenVerifierWithCode}
          />
        ) : activeTab === "verificar" ? (
          <ReceiptVerifierView initialCode={verifyCodeParam} />
        ) : activeTab === "institucional" ? (
          <BackofficeView
            institutions={meta.institutions}
            onCatalogChanged={() => setReloadCounter((c) => c + 1)}
          />
        ) : activeInstitutionSection ? (
          <InstitutionSection
            institution={activeInstitutionSection}
            procedures={sectionProcedures}
            onBack={() => setActiveInstitutionSection(null)}
            onSelectProcedure={handleSelectProcedure}
          />
        ) : activeTab === "entes" ? (
          <section className="space-y-8 animate-fade-up">
            <SectionHeading
              eyebrow="Directorio Nacional"
              title="Organismos y Entes Públicos Integrados"
              description="Accede directamente a la ventanilla digital de cada institución."
            />
            <InstitutionGrid
              institutions={meta.institutions}
              procedureCounts={procedureCounts}
              onSelect={handleOpenInstitution}
              loading={loading}
            />
          </section>
        ) : activeTab === "catalogo" ? (
          <CatalogSection
            query={query}
            onQueryChange={setQuery}
            selectedInstitution={selectedInstitutionCode}
            onInstitutionChange={setSelectedInstitutionCode}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            meta={meta}
            procedureCounts={procedureCounts}
            procedures={procedures}
            loading={loading}
            onSelectProcedure={handleSelectProcedure}
            onClearFilters={clearFilters}
          />
        ) : (
          /* Página Principal de Inicio */
          <div className="space-y-10 sm:space-y-16 animate-fade-up">
            <HomeHero
              onSearch={handleHeroSearch}
              stats={{
                institutions: meta.institutions.length || 4,
                procedures: allProcedures.length || 5,
              }}
            />

            {/* Franja rápida de Carpeta Ciudadana */}
            <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-slate-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3.5 sm:gap-4">
                {citizenProfile ? (
                  <CitizenPhoto
                    photoUrl={citizenProfile.photoUrl}
                    name={citizenProfile.name}
                    className="w-12 h-14 sm:w-14 sm:h-16 rounded-2xl ring-2 ring-emerald-400 shadow-xs shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <FolderLock className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                    {citizenProfile
                      ? `Carpeta activa: ${citizenProfile.name} (${citizenProfile.id})`
                      : "Activa tu Carpeta Ciudadana Interoperable"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {citizenProfile
                      ? `Tienes ${citizenProfile.documents?.length || 0} documentos estatales listos para exonerarte de copias físicas.`
                      : "Vincula tu cédula en segundos para que SAIME, SENIAT y Registro Civil marquen lo que ya validaron."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                {citizenProfile ? "Ver mis documentos" : "Vincular mi cédula"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Secciones de Organismos con Logos Grandes */}
            <section className="space-y-6">
              <SectionHeading
                eyebrow="Organismos Públicos"
                title="Ventanillas por Institución"
                description="Selecciona el organismo correspondiente para ver sus trámites habilitados."
                action={
                  <button
                    type="button"
                    onClick={() => handleNavigate("entes")}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-gov-800 hover:underline cursor-pointer"
                  >
                    Ver directorio completo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                }
              />
              <InstitutionGrid
                institutions={meta.institutions}
                procedureCounts={procedureCounts}
                onSelect={handleOpenInstitution}
                loading={loading}
              />
            </section>

            <HowItWorks />

            {/* Trámites destacados */}
            <section className="space-y-6">
              <SectionHeading
                eyebrow="Acceso Directo"
                title="Trámites Más Consultados"
                description="Inicia cualquiera de estos trámites con evaluación condicional e interoperabilidad."
                action={
                  <button
                    type="button"
                    onClick={() => handleNavigate("catalogo")}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-gov-800 hover:underline cursor-pointer"
                  >
                    Ir al buscador avanzado
                    <ArrowRight className="w-4 h-4" />
                  </button>
                }
              />
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {allProcedures.slice(0, 6).map((proc) => (
                  <ProcedureCard
                    key={proc.id}
                    procedure={proc}
                    onSelect={handleSelectProcedure}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <GovFooter institutions={meta.institutions} onNavigate={handleNavigate} />

      <GlobalQueueNotifier />

      <MobileBottomNav
        items={MOBILE_PORTAL_DOCK}
        activeKey={selectedProcedure ? "catalogo" : activeInstitutionSection ? "entes" : activeTab}
        onSelect={handleNavigate}
        label="Navegación móvil de TramiVen"
      />
    </div>
  );
}
