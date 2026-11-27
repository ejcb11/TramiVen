import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Loader2,
  MapPin,
  QrCode,
  Radio,
  Users,
  WifiOff,
  XCircle,
  Clock,
} from "lucide-react";
import { cancelTicket, fetchTicket, ticketStreamUrl } from "./api.js";
import { StatusChip, beep, formatTime } from "./ui.jsx";

export default function TicketTracker({ code, onReset }) {
  const [ticket, setTicket] = useState(null);
  const [connection, setConnection] = useState("connecting"); // live | reconnecting | offline
  const [error, setError] = useState("");
  const [alertText, setAlertText] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const knownNotifications = useRef(null);

  function applyTicket(next) {
    setTicket(next);
    const count = next.notifications.length;
    if (knownNotifications.current !== null && count > knownNotifications.current) {
      const latest = next.notifications[count - 1];
      setAlertText(latest.message);
      beep();
      navigator.vibrate?.([200, 100, 200]);
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Fila Cero", { body: latest.message });
      }
    }
    knownNotifications.current = count;
  }

  useEffect(() => {
    let closed = false;
    let source = null;
    let pollTimer = null;

    const poll = () =>
      fetchTicket(code)
        .then((data) => {
          if (!closed) applyTicket(data);
          setError("");
        })
        .catch((err) => {
          if (!closed && err.status === 404) setError(err.message);
        });

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(poll, 4000);
    }
    function stopPolling() {
      clearInterval(pollTimer);
      pollTimer = null;
    }

    function connect() {
      if (closed) return;
      source = new EventSource(ticketStreamUrl(code));
      source.onopen = () => {
        setConnection("live");
        stopPolling();
      };
      source.addEventListener("snapshot", (event) => {
        const data = JSON.parse(event.data);
        applyTicket(data);
        setConnection("live");
        if (!data.is_active) {
          source.close();
          stopPolling();
        }
      });
      source.onerror = () => {
        // El navegador reintenta solo; mientras tanto se consulta por polling (resiliencia).
        setConnection(navigator.onLine ? "reconnecting" : "offline");
        startPolling();
      };
    }

    poll();
    connect();
    const onOnline = () => {
      poll();
      setConnection("reconnecting");
    };
    window.addEventListener("online", onOnline);

    return () => {
      closed = true;
      source?.close();
      stopPolling();
      window.removeEventListener("online", onOnline);
    };
  }, [code]);

  async function handleCancel() {
    if (!window.confirm("¿Seguro que deseas cancelar tu turno?")) return;
    try {
      setCancelling(true);
      applyTicket(await cancelTicket(code));
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelling(false);
    }
  }

  if (error && !ticket) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white ring-1 ring-rose-200 p-8 text-center space-y-4">
        <p className="text-rose-700 font-semibold">{error}</p>
        <button
          type="button"
          onClick={onReset}
          className="px-5 py-2.5 rounded-xl bg-gov-900 text-white text-sm font-bold cursor-pointer"
        >
          Volver
        </button>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" /> Cargando tu turno…
      </div>
    );
  }

  const closed = !ticket.is_active;
  const inService = ticket.status === "in_service";

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-up">
      {alertText && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50 ring-2 ring-amber-400 p-4 flex items-start gap-3 animate-fade-in"
        >
          <BellRing className="w-6 h-6 text-amber-600 shrink-0 animate-pulse" />
          <div className="flex-1 text-sm font-semibold text-amber-900">{alertText}</div>
          <button
            type="button"
            onClick={() => setAlertText("")}
            className="text-xs font-bold text-amber-700 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <section className="rounded-3xl bg-white ring-2 ring-gov-900 shadow-xl overflow-hidden">
        <div className="tricolor-bar h-1.5" />
        <div className="bg-gov-900 text-white px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-blue-200">{ticket.service_name}</p>
            <p className="text-sm font-semibold">{ticket.full_name} · {ticket.cedula_masked}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${
              closed
                ? "bg-white/15 text-blue-100"
                : connection === "live"
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-amber-500/20 text-amber-200"
            }`}
          >
            {closed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Finalizado
              </>
            ) : connection === "live" ? (
              <>
                <Radio className="w-3.5 h-3.5 animate-pulse" /> En vivo
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                {connection === "offline" ? "Sin conexión" : "Reconectando…"}
              </>
            )}
          </span>
        </div>

        <div className="p-5 sm:p-8 text-center space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Tu turno</p>
            <p className="font-mono text-5xl sm:text-7xl font-black text-gov-900 leading-tight">{ticket.code}</p>
            <div className="mt-2">
              <StatusChip status={ticket.status} label={ticket.status_label} />
            </div>
          </div>

          {inService && (
            <div className="rounded-2xl bg-emerald-600 text-white p-5 flex items-center justify-center gap-3">
              <MapPin className="w-7 h-7" />
              <p className="text-xl font-extrabold">Pasa a la {ticket.desk_name}</p>
            </div>
          )}

          {ticket.status === "attended" && (
            <p className="flex items-center justify-center gap-2 text-blue-800 font-semibold">
              <CheckCircle2 className="w-5 h-5" /> Atención finalizada a las {formatTime(ticket.finished_at)}. ¡Gracias!
            </p>
          )}
          {(ticket.status === "absent" || ticket.status === "cancelled") && (
            <p className="flex items-center justify-center gap-2 text-rose-700 font-semibold">
              <XCircle className="w-5 h-5" />
              {ticket.status === "absent"
                ? "No te presentaste a tiempo. Puedes solicitar un nuevo turno."
                : "Turno cancelado."}
            </p>
          )}

          {ticket.status === "waiting" || ticket.status === "next" ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
              <Metric icon={Users} label="Delante" value={ticket.people_ahead} />
              <Metric icon={MapPin} label="Posición" value={`#${ticket.position}`} />
              <Metric
                icon={Clock}
                label="Espera"
                value={ticket.estimated_wait_minutes ? `${ticket.estimated_wait_minutes} min` : "< 1 min"}
              />
            </div>
          ) : null}

          <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-3 text-sm text-slate-600">
            Atendiendo ahora en este servicio:{" "}
            <strong className="font-mono text-gov-900">
              {ticket.now_serving_code || "—"}
            </strong>
            {ticket.now_serving_desk && <span> · {ticket.now_serving_desk}</span>}
          </div>

          {ticket.status !== "attended" && ticket.status !== "cancelled" && ticket.status !== "absent" && (
            <p className="text-xs text-slate-500">
              Recibirás una alerta cuando falten {ticket.notify_threshold} turnos y otra cuando sea
              tu turno. Puedes cerrar esta página: al volver, consulta tu cédula para recuperarlo.
            </p>
          )}

          {ticket.receipt_code && (
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 ring-1 ring-emerald-200 px-3 py-1.5 rounded-full">
              <QrCode className="w-4 h-4" />
              Comprobante pre-validado {ticket.receipt_code}
              {ticket.procedure_title ? ` · ${ticket.procedure_title}` : ""}
            </p>
          )}
        </div>
      </section>

      {ticket.notifications.length > 0 && (
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <BellRing className="w-4 h-4 text-amber-500" /> Alertas enviadas
          </h3>
          <ul className="mt-3 space-y-2">
            {[...ticket.notifications].reverse().map((n, i) => (
              <li key={i} className="text-sm rounded-xl bg-slate-50 ring-1 ring-slate-200 px-3 py-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                  <span className="uppercase font-bold">{n.kind === "proximity" ? "Proximidad" : n.kind === "turn" ? "Tu turno" : "Re-llamado"}</span>
                  <span>{formatTime(n.created_at)} · {n.delivery}</span>
                </div>
                {n.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3 justify-center">
        {notifPermission === "default" && !closed && (
          <button
            type="button"
            onClick={() =>
              Notification.requestPermission().then((perm) => setNotifPermission(perm))
            }
            className="px-4 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Activar avisos del navegador
          </button>
        )}
        {ticket.status === "waiting" || ticket.status === "next" ? (
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancel}
            className="px-4 py-2.5 rounded-xl ring-1 ring-rose-300 bg-white text-sm font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer disabled:opacity-60"
          >
            Cancelar mi turno
          </button>
        ) : null}
        <button
          type="button"
          onClick={onReset}
          className="px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-bold cursor-pointer"
        >
          {closed ? "Solicitar nuevo turno" : "Salir del seguimiento"}
        </button>
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-3">
      <Icon className="w-4 h-4 text-blue-700 mx-auto" />
      <p className="text-2xl font-extrabold text-slate-900 mt-1">{value}</p>
      <p className="text-[11px] text-slate-500 font-medium">{label}</p>
    </div>
  );
}
