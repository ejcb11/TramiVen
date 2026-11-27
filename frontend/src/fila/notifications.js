/**
 * Motor compartido de alertas para Fila Cero (sonido Web Audio desbloqueado,
 * notificaciones nativas de escritorio y deduplicación por turno/sesión).
 */

export const TICKET_STORAGE_KEY = "fila_ticket_code";
const MUTED_STORAGE_KEY = "fila_sound_muted";

let audioCtx = null;
let unlockInstalled = false;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === "closed") {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

/** Desbloquea el AudioContext en el primer gesto del usuario (evita bloqueo de autoplay en Firefox/Chrome). */
export function unlockAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch {
    /* Ignorar si el navegador restringe Web Audio */
  }
}

export function installAudioUnlock() {
  if (typeof window === "undefined" || unlockInstalled) return;
  unlockInstalled = true;
  const handler = () => unlockAudio();
  window.addEventListener("pointerdown", handler, { passive: true });
  window.addEventListener("keydown", handler, { passive: true });
}

export function isSoundMuted() {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSoundMuted(muted) {
  try {
    localStorage.setItem(MUTED_STORAGE_KEY, muted ? "1" : "0");
  } catch {
    /* Ignorar */
  }
}

/**
 * Reproduce un timbre claro y audible según el tipo de evento:
 * - "proximity": 2 tonos ascendentes amigables (recordatorio)
 * - "turn" / "recall": 3 tonos tipo sala de espera (¡es tu turno!)
 * - "test": 2 tonos de prueba
 */
export async function playChime(kind = "turn", { force = false } = {}) {
  if (!force && isSoundMuted()) return false;
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const sequences = {
      proximity: [
        { freq: 659.25, start: 0.0, dur: 0.22 },   // E5
        { freq: 880.0, start: 0.24, dur: 0.34 },   // A5
      ],
      turn: [
        { freq: 587.33, start: 0.0, dur: 0.18 },   // D5
        { freq: 783.99, start: 0.2, dur: 0.18 },   // G5
        { freq: 1174.66, start: 0.4, dur: 0.45 },  // D6
      ],
      recall: [
        { freq: 783.99, start: 0.0, dur: 0.16 },   // G5
        { freq: 1046.5, start: 0.18, dur: 0.16 },  // C6
        { freq: 783.99, start: 0.38, dur: 0.16 },  // G5
        { freq: 1046.5, start: 0.56, dur: 0.4 },   // C6
      ],
      test: [
        { freq: 659.25, start: 0.0, dur: 0.15 },
        { freq: 987.77, start: 0.17, dur: 0.25 },
      ],
    };

    const notes = sequences[kind] || sequences.turn;
    const now = ctx.currentTime + 0.02;

    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.28, now + start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
    return true;
  } catch {
    return false;
  }
}

export function getNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestDesktopNotificationPermission() {
  unlockAudio();
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Dispara notificación nativa del sistema operativo (con ícono de TramiVen y foco al hacer clic). */
export function showDesktopNotification({ title, body, kind = "proximity", tag }) {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  const options = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: tag || `tramiven-fila-${kind}-${Date.now()}`,
    renotify: true,
    requireInteraction: kind === "turn" || kind === "recall",
  };

  try {
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      if (!window.location.pathname.includes("fila-cero")) {
        window.location.href = "/fila-cero.html#/";
      }
      notif.close();
    };
    return true;
  } catch {
    // Fallback en Android Chrome / PWA donde new Notification puede exigir ServiceWorker
    navigator.serviceWorker?.ready
      ?.then((reg) => reg.showNotification(title, options))
      .catch(() => {});
    return false;
  }
}

/**
 * Devuelve solo las notificaciones de este turno que aún NO se han alertado
 * en esta sesión del navegador, marcándolas de forma atómica para evitar duplicados.
 */
export function claimUnseenNotifications(ticketCode, notifications = []) {
  if (!ticketCode || !Array.isArray(notifications) || notifications.length === 0) {
    return [];
  }
  const key = `fila_seen_notifs_${ticketCode}`;
  let seen = [];
  try {
    seen = JSON.parse(sessionStorage.getItem(key) || "[]");
  } catch {
    seen = [];
  }
  const seenSet = new Set(seen);
  const fresh = [];

  notifications.forEach((n, idx) => {
    const id = `${idx}:${n.kind}:${n.created_at}`;
    if (!seenSet.has(id)) {
      seenSet.add(id);
      fresh.push(n);
    }
  });

  if (fresh.length > 0) {
    try {
      sessionStorage.setItem(key, JSON.stringify([...seenSet]));
    } catch {
      /* Ignorar */
    }
  }
  return fresh;
}

export function getActiveTicketCode() {
  try {
    return localStorage.getItem(TICKET_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setActiveTicketCode(code) {
  try {
    if (code) localStorage.setItem(TICKET_STORAGE_KEY, code);
    else localStorage.removeItem(TICKET_STORAGE_KEY);
  } catch {
    /* Ignorar */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tramiven:ticket-changed", { detail: code || "" }));
  }
}
