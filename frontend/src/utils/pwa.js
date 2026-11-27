import { useEffect, useState } from "react";

let deferredPromptEvent = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn(deferredPromptEvent));
}

/** Registra el Service Worker y captura el evento de instalación PWA una sola vez. */
export function initPwa() {
  if (typeof window === "undefined") return;

  if (!window.__tramivenPwaInit) {
    window.__tramivenPwaInit = true;

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredPromptEvent = event;
      notifyListeners();
    });

    window.addEventListener("appinstalled", () => {
      deferredPromptEvent = null;
      notifyListeners();
    });

    if ("serviceWorker" in navigator) {
      const registerSw = () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          /* En entornos sin HTTPS/localhost el SW no se registra; la app sigue funcionando normal */
        });
      };
      if (document.readyState === "complete") {
        registerSw();
      } else {
        window.addEventListener("load", registerSw, { once: true });
      }
    }
  }
}

export function usePwaStatus() {
  const [installEvent, setInstallEvent] = useState(deferredPromptEvent);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [isStandalone, setIsStandalone] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia?.("(display-mode: standalone)")?.matches ||
        Boolean(window.navigator.standalone)
      : false
  );

  useEffect(() => {
    const onPromptChange = (ev) => setInstallEvent(ev);
    listeners.add(onPromptChange);

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onInstalled = () => setIsStandalone(true);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      listeners.delete(onPromptChange);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function promptInstall() {
    if (!installEvent) return false;
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice.catch(() => ({ outcome: "dismissed" }));
    if (outcome === "accepted") {
      deferredPromptEvent = null;
      notifyListeners();
      setIsStandalone(true);
      return true;
    }
    return false;
  }

  return {
    canInstall: Boolean(installEvent) && !isStandalone,
    isStandalone,
    isOffline,
    promptInstall,
  };
}
