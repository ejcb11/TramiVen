/** Marca TramiVen: isotipo + logotipo tipográfico sin colisión en barras de navegación. */
export default function Brand({
  badge = "GOB.VE",
  badgeTone = "gold",
  subtitle,
  compactAtXl = false,
  size = "md",
}) {
  const large = size === "lg";
  const badgeClasses =
    badgeTone === "emerald"
      ? "bg-emerald-400 text-slate-950"
      : "bg-yellow-400 text-slate-950";

  const subtitleVisibility = compactAtXl
    ? "hidden sm:block xl:hidden 2xl:block"
    : "hidden sm:block";

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 shrink-0 select-none">
      <img
        src="/logos/tramiven-mark.svg"
        alt="Logo TramiVen"
        className={`${
          large ? "w-11 h-11" : "w-10 h-10 sm:w-11 sm:h-11"
        } rounded-xl shadow-md shadow-black/30 ring-1 ring-white/15 shrink-0 group-hover:scale-105 transition`}
      />
      <span className="leading-tight text-left">
        <span className="flex items-center gap-2">
          <span
            className={`font-black tracking-tight text-white ${
              large ? "text-xl sm:text-2xl" : "text-lg sm:text-[1.25rem]"
            }`}
          >
            Trami<span className="text-yellow-300">Ven</span>
          </span>
          {badge && (
            <span
              className={`text-[10px] font-extrabold tracking-wide px-1.5 py-0.5 rounded-md ${badgeClasses}`}
            >
              {badge}
            </span>
          )}
        </span>
        {subtitle && (
          <span className={`${subtitleVisibility} text-[11px] font-medium text-blue-200/90 whitespace-nowrap`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
