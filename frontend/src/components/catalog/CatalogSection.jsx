import { SearchX, Search, SlidersHorizontal, X } from "lucide-react";
import ProcedureCard from "./ProcedureCard.jsx";
import SectionHeading from "../ui/SectionHeading.jsx";

function CardSkeleton() {
  return (
    <div className="bg-white rounded-3xl ring-1 ring-slate-200 p-6 space-y-5 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-slate-200" />
        <div className="space-y-2 flex-1">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-3 w-24 rounded bg-slate-100" />
        </div>
      </div>
      <div className="h-4 w-4/5 rounded bg-slate-200" />
      <div className="h-3 w-full rounded bg-slate-100" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-14 rounded-xl bg-slate-100" />
        <div className="h-14 rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap transition cursor-pointer ${
        active
          ? "bg-gov-900 text-white font-semibold shadow-xs"
          : "bg-slate-50 lg:bg-transparent text-slate-700 hover:bg-slate-100 ring-1 ring-slate-200 lg:ring-0"
      }`}
    >
      {children}
    </button>
  );
}

export default function CatalogSection({
  query,
  onQueryChange,
  selectedInstitution,
  onInstitutionChange,
  selectedCategory,
  onCategoryChange,
  meta,
  procedureCounts,
  procedures,
  loading,
  onSelectProcedure,
  onClearFilters,
}) {
  const hasFilters = Boolean(query || selectedInstitution || selectedCategory);

  return (
    <section className="space-y-8 animate-fade-up">
      <SectionHeading
        eyebrow="Catálogo unificado"
        title="Todos los trámites en un solo lugar"
        description="Filtra por organismo o categoría y abre la ficha técnica estandarizada."
      />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Panel de filtros */}
        <aside className="min-w-0 lg:col-span-3 lg:sticky lg:top-28 bg-white rounded-2xl sm:rounded-3xl ring-1 ring-slate-200 shadow-sm p-4 sm:p-5 space-y-4 sm:space-y-6">
          <label className="relative block">
            <span className="sr-only">Buscar trámite</span>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Buscar trámite…"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </label>

          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 px-1 mb-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Organismo
            </p>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto scrollbar-none pb-1 lg:pb-0">
              <FilterButton active={!selectedInstitution} onClick={() => onInstitutionChange("")}>
                <span>Todos</span>
              </FilterButton>
              {meta.institutions.map((inst) => (
                <FilterButton
                  key={inst.code}
                  active={selectedInstitution === inst.code}
                  onClick={() => onInstitutionChange(selectedInstitution === inst.code ? "" : inst.code)}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <img src={inst.logo_url} alt="" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg object-contain p-0.5 bg-white ring-1 ring-slate-200" />
                    <span className="truncate">{inst.code}</span>
                  </span>
                  <span className="text-[11px] opacity-75">{procedureCounts[inst.code] || 0}</span>
                </FilterButton>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1 mb-2">Categoría</p>
            <div className="flex flex-wrap gap-2">
              {meta.categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onCategoryChange(selectedCategory === category ? "" : category)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold ring-1 transition cursor-pointer ${
                    selectedCategory === category
                      ? "bg-emerald-600 text-white ring-emerald-600"
                      : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="w-full text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </aside>

        {/* Resultados */}
        <div className="min-w-0 lg:col-span-9 space-y-4">
          <p className="text-sm text-slate-500 px-1">
            {loading
              ? "Buscando trámites…"
              : `${procedures.length} trámite${procedures.length === 1 ? "" : "s"} encontrado${
                  procedures.length === 1 ? "" : "s"
                }`}
          </p>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((key) => (
                <CardSkeleton key={key} />
              ))}
            </div>
          ) : procedures.length === 0 ? (
            <div className="bg-white rounded-3xl ring-1 ring-slate-200 p-12 text-center space-y-3">
              <SearchX className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-800">No encontramos trámites con esos criterios</p>
              <p className="text-sm text-slate-500">Prueba con otra palabra o limpia los filtros.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {procedures.map((proc) => (
                <ProcedureCard key={proc.id} procedure={proc} onSelect={onSelectProcedure} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
