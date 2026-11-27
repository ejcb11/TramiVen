/**
 * Barra inferior flotante estilo app Android (cápsula oscura + pestaña activa blanca expandible).
 * Visible en móvil y tablet (< lg) con soporte safe-area para modo PWA instalado.
 */
export default function MobileBottomNav({ items, activeKey, onSelect, label = "Navegación móvil" }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 lg:hidden flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label={label}
        className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-gov-950/95 backdrop-blur-xl p-1.5 shadow-[0_14px_34px_rgba(6,22,52,0.55)] ring-1 ring-white/15 max-w-[calc(100vw-1.5rem)]"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeKey;
          const sharedClasses = active
            ? "bg-white text-gov-950 rounded-full h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold shadow-sm whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer"
            : "relative w-10 h-10 rounded-full text-blue-200/80 hover:text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer";

          const content = (
            <>
              <Icon className={active ? "w-[18px] h-[18px] stroke-[2.3] shrink-0" : "w-[19px] h-[19px] stroke-[1.9] shrink-0"} />
              {active && <span>{item.label}</span>}
              {!active && item.dot && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-yellow-400"
                />
              )}
            </>
          );

          if (item.href) {
            return (
              <a
                key={item.key}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={sharedClasses}
              >
                {content}
              </a>
            );
          }

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect?.(item.key)}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={sharedClasses}
            >
              {content}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
