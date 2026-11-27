import { useEffect, useRef, useState } from "react";
import { BellRing, ExternalLink, MapPin, Volume2, X } from "lucide-react";
import { fetchTicket, ticketStreamUrl } from "./api.js";
import {
  TICKET_STORAGE_KEY,
  claimUnseenNotifications,
  getActiveTicketCode,
  installAudioUnlock,
  playChime,
  showDesktopNotification,
} from "./notifications.js";

/**
 * Monitor global de Fila Cero montado en TODO TramiVen (portal y módulo de turnos).
 * Mantiene vivo el stream SSE del turno activo y dispara toast flotante + sonido +
 * notificación nativa de escritorio aunque el ciudadano navegue a otra sección o pestaña.
 */
export default function GlobalQueueNotifier() {
  const [ticketCode, setTicketCode] = useState(getActiveTicketCode);
  const [toast, setToast] = useState(null);
  const baseTitleRef = useRef(typeof document !== "undefined" ? document.title : "TramiVen");

  useEffect(() => {
    installAudioUnlock();

    const syncCode = () => setTicketCode(getActiveTicketCode());
    const onCustom = (e) => setTicketCode(e.detail || getActiveTicketCode());
    const onStorage = (e) => {
      if (e.key === TICKET_STORAGE_KEY) syncCode();
    };
    const onTestAlert = (e) => {
      const detail = e.detail || {};
      setToast({
        code: detail.code || ticketCode || "B-001",
        kind: detail.kind || "turn",
        title: detail.title || "Aviso de prueba · Fila Cero",
        message: detail.message || "Sonido y notificaciones de escritorio funcionando correctamente.",
        desk: detail.desk || null,
      });
    };

    window.addEventListener("tramiven:ticket-changed", onCustom);
    window.addEventListener("tramiven:test-alert", onTestAlert);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("tramiven:ticket-changed", onCustom);
      window.removeEventListener("tramiven:test-alert", onTestAlert);
      window.removeEventListener("storage", onStorage);
    };
  }, [ticketCode]);

  useEffect(() => {
    if (!ticketCode) return undefined;
    let closed = false;
    let source = null;
    let pollTimer = null;

    function handleSnapshot(snapshot) {
      if (closed || !snapshot) return;
      const unseen = claimUnseenNotifications(snapshot.code, snapshot.notifications);
      if (unseen.length > 0) {
        const latest = unseen[unseen.length - 1];
        const isTurn = latest.kind === "turn" || latest.kind === "recall";
        const title =
          latest.kind === "turn"
            ? `¡Es tu turno! ${snapshot.code}`
            : latest.kind === "recall"
            ? `Re-llamado de taquilla · ${snapshot.code}`
            : `Tu turno ${snapshot.code} está próximo`;

        playChime(latest.kind);
        navigator.vibrate?.(isTurn ? [250, 100, 250, 100, 350] : [200, 100, 200]);
        showDesktopNotification({
          title: `TramiVen · ${title}`,
          body: latest.message,
          kind: latest.kind,
          tag: `tramiven-${snapshot.code}-${latest.kind}-${snapshot.notifications.length}`,
        });

        setToast({
          code: snapshot.code,
          kind: latest.kind,
          title,
          message: latest.message,
          desk: snapshot.desk_name || null,
        });

        document.title = `🔔 ${title} · TramiVen`;
      }

      if (!snapshot.is_active) {
        source?.close();
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    const poll = () =>
      fetchTicket(ticketCode)
        .then(handleSnapshot)
        .catch(() => {});

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(poll, 3000);
    }

    function connect() {
      if (closed) return;
      source = new EventSource(`${ticketStreamUrl(ticketCode)}?interval=1`);
      source.onopen = () => {
        clearInterval(pollTimer);
        pollTimer = null;
      };
      source.addEventListener("snapshot", (event) => {
        try {
          handleSnapshot(JSON.parse(event.data));
        } catch {
          /* Ignorar evento malformado */
        }
      });
      source.onerror = () => {
        startPolling();
      };
    }

    poll();
    connect();

    return () => {
      closed = true;
      source?.close();
      clearInterval(pollTimer);
      document.title = baseTitleRef.current;
    };
  }, [ticketCode]);

  function dismiss() {
    setToast(null);
    document.title = baseTitleRef.current;
  }

  if (!toast) return null;

  const isUrgent = toast.kind === "turn" || toast.kind === "recall";
  const inFilaTracker =
    typeof window !== "undefined" &&
    window.location.pathname.includes("fila-cero") &&
    (!window.location.hash || window.location.hash === "#/");

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-28 right-3 sm:right-5 z-[60] w-[calc(100vw-1.5rem)] max-w-sm animate-fade-up"
    >
      <div
        className={`rounded-2xl shadow-2xl overflow-hidden ring-2 ${
          isUrgent
            ? "bg-emerald-950 text-white ring-emerald-400"
            : "bg-gov-950 text-white ring-yellow-400"
        }`}
      >
        <div className="tricolor-bar h-1" />
        <div className="p-4 flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isUrgent ? "bg-emerald-500 text-white" : "bg-yellow-400 text-slate-950"
            }`}
          >
            {isUrgent ? (
              <MapPin className="w-5 h-5 animate-bounce" />
            ) : (
              <BellRing className="w-5 h-5 animate-pulse" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-extrabold text-sm leading-tight">{toast.title}</p>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Cerrar notificación"
                className="p-1 -m-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-blue-100 leading-relaxed">{toast.message}</p>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              {!inFilaTracker && (
                <a
                  href="/fila-cero.html#/"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-gov-950 text-xs font-extrabold hover:bg-blue-50 transition"
                >
                  Ver mi turno
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => playChime(toast.kind, { force: true })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Repetir tono
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
