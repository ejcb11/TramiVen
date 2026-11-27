import { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  QrCode,
  Radio,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  XCircle,
} from "lucide-react";
import { cancelTicket, fetchTicket, ticketStreamUrl } from "./api.js";
import {
  getNotificationPermission,
  isSoundMuted,
  playChime,
  requestDesktopNotificationPermission,
  setSoundMuted,
  showDesktopNotification,
  unlockAudio,
} from "./notifications.js";
import { StatusChip, formatTime } from "./ui.jsx";

export default function TicketTracker({ code, onReset }) {
  const [ticket, setTicket] = useState(null);
  const [connection, setConnection] = useState("connecting"); // live | reconnecting | offline
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [muted, setMuted] = useState(isSoundMuted);
  const [notifPermission, setNotifPermission] = useState(getNotificationPermission);

  useEffect(() => {
    let closed = false;
    let source = null;
    let pollTimer = null;

    const poll = () =>
      fetchTicket(code)
        .then((data) => {
          if (!closed) setTicket(data);
          setError("");
        })
        .catch((err) => {
          if (!closed && err.status === 404) setError(err.message);
        });

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(poll, 3000);
    }
    function stopPolling() {
      clearInterval(pollTimer);
      pollTimer = null;
    }

    function connect() {
      if (closed) return;
      source = new EventSource(`${ticketStreamUrl(code)}?interval=1`);
      source.onopen = () => {
        setConnection("live");
        stopPolling();
      };
      source.addEventListener("snapshot", (event) => {
        const data = JSON.parse(event.data);
        setTicket(data);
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

  function toggleMute() {
    unlockAudio();
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) {
      playChime("test", { force: true });
    }
  }

  async function handleEnableDesktopAlerts() {
    const perm = await requestDesktopNotificationPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      playChime("test", { force: true });
      showDesktopNotification({
        title: "TramiVen · Avisos de escritorio activos",
        body: `Te notificaremos cuando falten pocos turnos y cuando llamen a ${code}.`,
        kind: "proximity",
        tag: `tramiven-ready-${code}`,
      });
    }
  }

  async function handleTestAlert() {
    unlockAudio();
    await playChime("turn", { force: true });
    const perm = notifPermission === "default"
      ? await requestDesktopNotificationPermission()
      : notifPermission;
    setNotifPermission(perm);
    if (perm === "granted") {
      showDesktopNotification({
        title: `TramiVen · Prueba de aviso (${code})`,
        body: "Así sonará y aparecerá la notificación cuando se acerque o llegue tu turno.",
        kind: "turn",
        tag: `tramiven-test-${Date.now()}`,
      });
    }
    window.dispatchEvent(
      new CustomEvent("tramiven:test-alert", {
        detail: {
          code,
          kind: "turn",
          title: `Prueba de notificación · ${code}`,
          message: "Sonido y aviso visual activos. Recibirás esta alerta cuando falten 3 turnos y al ser llamado.",
        },
      })
    );
  }

  async function handleCancel() {
    if (!window.confirm("¿Seguro que deseas cancelar tu turno?")) return;
    try {
      setCancelling(true);
      setTicket(await cancelTicket(code));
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
  const latestAlert =
    ticket.notifications.length > 0
      ? ticket.notifications[ticket.notifications.length - 1]
      : null;

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-up">
      {/* Banner visible para activar avisos de escritorio si el navegador aún no tiene permiso */}
      {!closed && notifPermission === "default" && (
        <div className="rounded-2xl bg-blue-50 ring-1 ring-blue-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-gov-900 text-yellow-300 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <p className="text-xs sm:text-sm text-slate-800">
              <strong>Activa avisos de escritorio y sonido</strong> para que te notifiquemos aunque
              cambies de pestaña.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnableDesktopAlerts}
            className="px-4 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Activar avisos
          </button>
        </div>
      )}

      {/* Aviso destacado del último evento (proximidad / tu turno / re-llamado) */}
      {!closed && latestAlert && (
        <div
          role="status"
          className={`rounded-2xl p-4 flex items-start gap-3 ring-2 ${
            latestAlert.kind === "turn" || latestAlert.kind === "recall"
              ? "bg-emerald-50 ring-emerald-400 text-emerald-950"
              : "bg-amber-50 ring-amber-400 text-amber-950"
          }`}
        >
          <BellRing
            className={`w-6 h-6 shrink-0 animate-pulse ${
              latestAlert.kind === "turn" || latestAlert.kind === "recall"
                ? "text-emerald-600"
                : "text-amber-600"
            }`}
          />
          <div className="flex-1 text-sm font-semibold">{latestAlert.message}</div>
        </div>
      )}

      <section className="rounded-3xl bg-white ring-2 ring-gov-900 shadow-xl overflow-hidden">
        <div className="tricolor-bar h-1.5" />
        <div className="bg-gov-900 text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-200 truncate">
              {ticket.service_name}
            </p>
            <p className="text-sm font-semibold truncate">
              {ticket.full_name} · {ticket.cedula_masked}
            </p>
          </div>
          <span
            className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${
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
            <p className="font-mono text-5xl sm:text-7xl font-black text-gov-900 leading-tight">
              {ticket.code}
            </p>
            <div className="mt-2">
              <StatusChip status={ticket.status} label={ticket.status_label} />
            </div>
          </div>

          {inService && (
            <div className="rounded-2xl bg-emerald-600 text-white p-5 flex items-center justify-center gap-3 shadow-lg">
              <MapPin className="w-7 h-7 shrink-0 animate-bounce" />
              <p className="text-xl font-extrabold">Pasa a la {ticket.desk_name}</p>
            </div>
          )}

          {ticket.status === "attended" && (
            <p className="flex items-center justify-center gap-2 text-blue-800 font-semibold">
              <CheckCircle2 className="w-5 h-5" /> Atención finalizada a las{" "}
              {formatTime(ticket.finished_at)}. ¡Gracias!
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
                value={
                  ticket.estimated_wait_minutes ? `${ticket.estimated_wait_minutes} min` : "< 1 min"
                }
              />
            </div>
          ) : null}

          <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-3 text-sm text-slate-600">
            Atendiendo ahora en este servicio:{" "}
            <strong className="font-mono text-gov-900">{ticket.now_serving_code || "—"}</strong>
            {ticket.now_serving_desk && <span> · {ticket.now_serving_desk}</span>}
          </div>

          {/* Controles rápidos de sonido y prueba de notificación */}
          {!closed && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={toggleMute}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ring-1 transition cursor-pointer ${
                  muted
                    ? "bg-slate-100 text-slate-600 ring-slate-300"
                    : "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100"
                }`}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {muted ? "Sonido silenciado" : "Sonido activo"}
              </button>

              <button
                type="button"
                onClick={handleTestAlert}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-gov-900 ring-1 ring-blue-200 hover:bg-blue-100 transition cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                Probar aviso y sonido
              </button>

              {notifPermission === "denied" && (
                <span className="text-[11px] text-rose-600 font-medium">
                  Notificaciones bloqueadas en el navegador (el aviso en pantalla y sonido siguen activos).
                </span>
              )}
            </div>
          )}

          {!closed && (
            <p className="text-xs text-slate-500">
              Recibirás alerta sonora y visual cuando falten {ticket.notify_threshold} turnos y
              cuando sea tu turno exacto, incluso si navegas por otras secciones de TramiVen.
            </p>
          )}

          {ticket.receipt_code && (
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 ring-1 ring-emerald-200 px-3 py-1.5 rounded-full">
              <QrCode className="w-4 h-4 shrink-0" />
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
                  <span className="uppercase font-bold">
                    {n.kind === "proximity"
                      ? "Proximidad"
                      : n.kind === "turn"
                      ? "Tu turno"
                      : "Re-llamado"}
                  </span>
                  <span>
                    {formatTime(n.created_at)} · {n.delivery}
                  </span>
                </div>
                {n.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3 justify-center">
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
