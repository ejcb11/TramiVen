export const STATUS_STYLES = {
  waiting: { chip: "bg-slate-100 text-slate-700 ring-slate-300", dot: "bg-slate-400" },
  next: { chip: "bg-amber-100 text-amber-800 ring-amber-300", dot: "bg-amber-500" },
  in_service: { chip: "bg-emerald-100 text-emerald-800 ring-emerald-300", dot: "bg-emerald-500" },
  attended: { chip: "bg-blue-100 text-blue-800 ring-blue-300", dot: "bg-blue-500" },
  absent: { chip: "bg-rose-100 text-rose-800 ring-rose-300", dot: "bg-rose-500" },
  cancelled: { chip: "bg-slate-200 text-slate-600 ring-slate-300", dot: "bg-slate-400" },
};

export function StatusChip({ status, label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.waiting;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ring-1 ${style.chip}`}
    >
      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}

export function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" });
}

export function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.15);
    });
  } catch {
    /* Audio no disponible */
  }
}
