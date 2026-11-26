// Identidad visual por organismo (acentos, chips y descripción corta)

const THEMES = {
  SAIME: {
    scope: "Identificación, migración y pasaportes",
    gradient: "from-blue-950 via-blue-800 to-blue-600",
    chip: "bg-blue-50 text-blue-800 ring-blue-200",
    accent: "text-blue-700",
  },
  SENIAT: {
    scope: "Tributos, aduanas y RIF",
    gradient: "from-red-950 via-red-800 to-rose-600",
    chip: "bg-rose-50 text-rose-800 ring-rose-200",
    accent: "text-rose-700",
  },
  SAREN: {
    scope: "Registros públicos y notarías",
    gradient: "from-blue-950 via-blue-800 to-amber-500",
    chip: "bg-amber-50 text-amber-800 ring-amber-200",
    accent: "text-amber-700",
  },
  INTT: {
    scope: "Licencias y transporte terrestre",
    gradient: "from-indigo-950 via-blue-800 to-sky-500",
    chip: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    accent: "text-indigo-700",
  },
};

const DEFAULT_THEME = {
  scope: "Organismo público nacional",
  gradient: "from-slate-900 via-slate-800 to-slate-600",
  chip: "bg-slate-100 text-slate-700 ring-slate-200",
  accent: "text-slate-700",
};

export function getInstitutionTheme(code) {
  return THEMES[code] || DEFAULT_THEME;
}
