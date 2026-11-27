import { useEffect, useRef, useState } from "react";
import { Megaphone, Monitor, WifiOff } from "lucide-react";
import { fetchBoard } from "./api.js";
import { beep, formatTime } from "./ui.jsx";

export default function PublicBoard() {
  const [board, setBoard] = useState(null);
  const [offline, setOffline] = useState(false);
  const [flash, setFlash] = useState("");
  const lastCall = useRef(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      fetchBoard()
        .then((data) => {
          if (!active) return;
          setBoard(data);
          setOffline(false);
          const latest = data.recent_calls[0];
          const signature = latest ? `${latest.code}@${latest.called_at}` : null;
          if (lastCall.current !== null && signature && signature !== lastCall.current) {
            setFlash(latest.code);
            beep();
            setTimeout(() => setFlash(""), 6000);
          }
          lastCall.current = signature ?? "";
        })
        .catch(() => active && setOffline(true));
    load();
    const timer = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (!board) {
    return <p className="text-center text-blue-200 py-24">Conectando con la sala de espera…</p>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-2xl sm:text-3xl font-extrabold">
          <Monitor className="w-8 h-8 text-yellow-300" /> Sala de espera · Turnos llamados
        </h1>
        {offline && (
          <span className="inline-flex items-center gap-1.5 text-sm text-amber-300 font-semibold">
            <WifiOff className="w-4 h-4" /> Sin conexión, reintentando…
          </span>
        )}
      </div>

      <section aria-label="Taquillas" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {board.desks.map((desk) => {
          const highlighted = flash && desk.current_code === flash;
          return (
            <div
              key={desk.id}
              className={`rounded-3xl p-5 ring-2 transition ${
                highlighted
                  ? "bg-emerald-500 ring-emerald-300 scale-[1.03] shadow-2xl"
                  : desk.current_code
                  ? "bg-white/10 ring-emerald-400/60"
                  : "bg-white/5 ring-white/10"
              }`}
            >
              <p className="text-sm font-bold text-blue-200">{desk.name}</p>
              <p className="text-xs text-blue-300/80">{desk.service_name}</p>
              <p className="font-mono text-6xl font-black mt-3 leading-none">
                {desk.current_code || "—"}
              </p>
              <p className="text-xs mt-2 text-blue-200">
                {desk.current_code
                  ? desk.recall_count
                    ? `Llamado #${desk.recall_count + 1}`
                    : "En atención"
                  : "Disponible"}
              </p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3 rounded-3xl bg-white/5 ring-1 ring-white/10 p-5">
          <h2 className="flex items-center gap-2 font-bold mb-3">
            <Megaphone className="w-5 h-5 text-yellow-300" /> Últimos llamados
          </h2>
          {board.recent_calls.length === 0 ? (
            <p className="text-sm text-blue-300">Aún no se han llamado turnos.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {board.recent_calls.map((call, i) => (
                <li key={`${call.code}-${call.called_at}`} className={`flex items-center justify-between py-2.5 ${i === 0 ? "text-white" : "text-blue-200"}`}>
                  <span className="font-mono text-2xl font-black">{call.code}</span>
                  <span className="text-sm">{call.desk_name || "—"}</span>
                  <span className="text-xs text-blue-300">{formatTime(call.called_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-2 rounded-3xl bg-white/5 ring-1 ring-white/10 p-5">
          <h2 className="font-bold mb-3">En espera por servicio</h2>
          <ul className="space-y-3">
            {board.services.map((s) => (
              <li key={s.code} className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                <span>
                  <span className="font-mono font-black text-yellow-300 mr-2">{s.code}</span>
                  <span className="text-sm font-semibold">{s.name}</span>
                </span>
                <span className="text-right">
                  <span className="text-2xl font-extrabold">{s.waiting_count}</span>
                  <span className="block text-[11px] text-blue-300">~{s.estimated_wait_minutes} min</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
