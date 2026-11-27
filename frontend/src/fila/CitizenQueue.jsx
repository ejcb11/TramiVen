import { useEffect, useState } from "react";
import { Loader2, QrCode, Search, Send, Ticket } from "lucide-react";
import CedulaInput from "../components/ui/CedulaInput.jsx";
import { createTicket, fetchQueueServices, recoverTickets } from "./api.js";
import {
  getActiveTicketCode,
  getNotificationPermission,
  requestDesktopNotificationPermission,
  setActiveTicketCode,
  unlockAudio,
} from "./notifications.js";
import TicketTracker from "./TicketTracker.jsx";
import { StatusChip } from "./ui.jsx";

const CHANNELS = [
  { value: "web", label: "Solo en esta pantalla", placeholder: "" },
  { value: "whatsapp", label: "WhatsApp", placeholder: "4141234567", kind: "phone" },
  { value: "sms", label: "SMS", placeholder: "4241234567", kind: "phone" },
  { value: "telegram", label: "Telegram", placeholder: "usuario", kind: "telegram" },
  { value: "email", label: "Correo electrónico", placeholder: "correo@ejemplo.com", kind: "email" },
];

const PHONE_CHANNELS = new Set(["whatsapp", "sms"]);
const NAME_ALLOWED_CHAR = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]$/;
const NAME_STRIP_REGEX = /[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]/g;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEGRAM_REGEX = /^[A-Za-z0-9_]{3,32}$/;

function readProfile() {
  try {
    return JSON.parse(localStorage.getItem("citizen_profile") || "null");
  } catch {
    return null;
  }
}

function sanitizePhoneDigits(raw = "") {
  let digits = String(raw).replace(/\D/g, "");
  if (digits.startsWith("58") && digits.length > 10) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 11);
}

function getCedulaDigits(cedula = "") {
  return String(cedula).replace(/\D/g, "");
}

export default function CitizenQueue() {
  const params = new URLSearchParams(window.location.search);
  const receiptParam = params.get("receipt") || "";
  const profile = readProfile();

  const [trackedCode, setTrackedCode] = useState(() =>
    receiptParam ? "" : getActiveTicketCode()
  );
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({
    service_code: receiptParam ? "B" : "A",
    cedula: params.get("cedula") || profile?.id || "",
    full_name: (params.get("name") || profile?.name || "").replace(NAME_STRIP_REGEX, ""),
    contact_channel: "web",
    contact_value: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [recovered, setRecovered] = useState(null);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (trackedCode) return undefined;
    let active = true;
    const load = () =>
      fetchQueueServices()
        .then((data) => active && setServices(data))
        .catch(() => active && setError("No se pudo conectar con el servidor de turnos."));
    load();
    const timer = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [trackedCode]);

  function track(code) {
    setActiveTicketCode(code);
    setTrackedCode(code);
    setRecovered(null);
    setError("");
  }

  function reset() {
    setActiveTicketCode("");
    setTrackedCode("");
    setRecovered(null);
  }

  function handleChannelChange(nextChannel) {
    setError("");
    setForm((prev) => {
      const keepPhone = PHONE_CHANNELS.has(prev.contact_channel) && PHONE_CHANNELS.has(nextChannel);
      return {
        ...prev,
        contact_channel: nextChannel,
        contact_value: keepPhone ? prev.contact_value : "",
      };
    });
  }

  function handleNameKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length === 1 && !NAME_ALLOWED_CHAR.test(event.key)) {
      event.preventDefault();
    }
  }

  function handleNameChange(event) {
    const cleaned = event.target.value.replace(NAME_STRIP_REGEX, "");
    setForm((prev) => ({ ...prev, full_name: cleaned }));
    if (error) setError("");
  }

  function handlePhoneKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length === 1 && !/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  }

  function handlePhoneChange(event) {
    setForm((prev) => ({ ...prev, contact_value: sanitizePhoneDigits(event.target.value) }));
    if (error) setError("");
  }

  function handleTelegramChange(event) {
    const cleaned = event.target.value.replace(/[^A-Za-z0-9_]/g, "").slice(0, 32);
    setForm((prev) => ({ ...prev, contact_value: cleaned }));
    if (error) setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    unlockAudio();
    if (getNotificationPermission() === "default") {
      requestDesktopNotificationPermission();
    }
    const cedulaDigits = getCedulaDigits(form.cedula);
    if (cedulaDigits.length < 5 || cedulaDigits.length > 9) {
      setError("La cédula debe tener entre 5 y 9 dígitos numéricos.");
      return;
    }

    const cleanName = form.full_name.replace(NAME_STRIP_REGEX, "").replace(/\s+/g, " ").trim();
    if (cleanName.length < 2) {
      setError("Indica tu nombre completo usando solo letras (sin números).");
      return;
    }

    let formattedContact = null;
    if (PHONE_CHANNELS.has(form.contact_channel)) {
      const rawDigits = sanitizePhoneDigits(form.contact_value);
      const localDigits = rawDigits.startsWith("0") && rawDigits.length === 11
        ? rawDigits.slice(1)
        : rawDigits;
      if (localDigits.length !== 10) {
        setError("Ingresa un número de teléfono venezolano válido de 10 dígitos (ej. 4141234567).");
        return;
      }
      formattedContact = `+58 ${localDigits}`;
    } else if (form.contact_channel === "email") {
      const email = form.contact_value.trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        setError("Ingresa un correo electrónico válido (ej. nombre@correo.com).");
        return;
      }
      formattedContact = email;
    } else if (form.contact_channel === "telegram") {
      const handle = form.contact_value.replace(/^@+/, "").trim();
      if (!TELEGRAM_REGEX.test(handle)) {
        setError("Usuario de Telegram inválido (3 a 32 letras, números o _, sin espacios).");
        return;
      }
      formattedContact = `@${handle}`;
    }

    try {
      setSubmitting(true);
      setError("");
      const ticket = await createTicket({
        service_code: form.service_code,
        cedula: form.cedula,
        full_name: cleanName,
        contact_channel: form.contact_channel,
        contact_value: formattedContact,
        receipt_code: receiptParam || null,
      });
      track(ticket.code);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) handleRecover();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecover() {
    const cedulaDigits = getCedulaDigits(form.cedula);
    if (cedulaDigits.length < 5 || cedulaDigits.length > 9) {
      setError("Escribe tu cédula completa (5 a 9 dígitos) para recuperar tu turno.");
      return;
    }
    try {
      setRecovering(true);
      const list = await recoverTickets(form.cedula);
      if (list.length === 1) track(list[0].code);
      else if (list.length === 0) setError("No hay turnos registrados para esa cédula.");
      else setRecovered(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setRecovering(false);
    }
  }

  if (trackedCode) return <TicketTracker code={trackedCode} onReset={reset} />;

  const selected = services.find((s) => s.code === form.service_code);
  const channel = CHANNELS.find((c) => c.value === form.contact_channel);
  const isPhoneChannel = PHONE_CHANNELS.has(form.contact_channel);
  const inputClass =
    "w-full rounded-xl ring-1 ring-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gov-600 outline-none bg-white";

  return (
    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6 animate-fade-up">
      <div className="text-center space-y-1.5 sm:space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gov-900">Pide tu turno sin hacer cola</h1>
        <p className="text-slate-600 text-xs sm:text-sm">
          Elige el servicio, recibe tu número y te avisamos cuando se acerque tu turno.
        </p>
      </div>

      {receiptParam && (
        <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 p-4 flex items-center gap-3 text-sm text-emerald-900">
          <QrCode className="w-6 h-6 shrink-0 text-emerald-700" />
          <p>
            Tu turno quedará vinculado al comprobante pre-validado <strong>{receiptParam}</strong>:
            el operador verá tu trámite y código pre-validado.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-slate-200 shadow-lg overflow-hidden">
        <div className="tricolor-bar h-1.5" />
        <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-800">1. Servicio requerido</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {(services.length ? services : [{ code: "A", name: "Cargando…", description: "" }]).map((s) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, service_code: s.code }))}
                  aria-pressed={form.service_code === s.code}
                  className={`text-left rounded-2xl p-4 ring-2 transition cursor-pointer ${
                    form.service_code === s.code
                      ? "ring-gov-700 bg-blue-50"
                      : "ring-slate-200 hover:ring-slate-300 bg-white"
                  }`}
                >
                  <span className="font-mono text-xs font-black text-gov-700">Serie {s.code}</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{s.name}</p>
                  {s.waiting_count !== undefined && (
                    <p className="text-xs text-slate-500 mt-2">
                      {s.waiting_count} en espera · ~{s.estimated_wait_minutes} min
                    </p>
                  )}
                </button>
              ))}
            </div>
            {selected?.description && (
              <p className="text-xs text-slate-500">{selected.description}</p>
            )}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-800">2. Tus datos</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="fila-cedula" className="block text-xs font-semibold text-slate-600">
                  Cédula de identidad (V / E · solo números)
                </label>
                <CedulaInput
                  id="fila-cedula"
                  required
                  value={form.cedula}
                  onChange={(nextVal) => {
                    setForm((prev) => ({ ...prev, cedula: nextVal }));
                    if (error) setError("");
                  }}
                  placeholder="18452910"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fila-nombre" className="block text-xs font-semibold text-slate-600">
                  Nombre completo (solo letras)
                </label>
                <input
                  id="fila-nombre"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.full_name}
                  onKeyDown={handleNameKeyDown}
                  onChange={handleNameChange}
                  placeholder="Nombre y apellido"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-800">3. ¿Cómo te avisamos?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={form.contact_channel}
                onChange={(e) => handleChannelChange(e.target.value)}
                className={inputClass}
                aria-label="Canal de contacto"
              >
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>

              {isPhoneChannel && (
                <div className="flex items-stretch rounded-xl bg-white ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-gov-600 overflow-hidden transition">
                  <span className="inline-flex items-center px-3 bg-slate-100 border-r border-slate-200 text-xs font-extrabold text-slate-700 shrink-0">
                    +58
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    minLength={10}
                    pattern="[0-9]{10,11}"
                    title="Ingresa solo números (ej. 4141234567)"
                    value={form.contact_value}
                    onKeyDown={handlePhoneKeyDown}
                    onChange={handlePhoneChange}
                    placeholder={channel.placeholder}
                    aria-label="Número de teléfono"
                    className="w-full min-w-0 px-3 py-2 text-sm font-mono tracking-wide text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
              )}

              {form.contact_channel === "telegram" && (
                <div className="flex items-stretch rounded-xl bg-white ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-gov-600 overflow-hidden transition">
                  <span className="inline-flex items-center px-3 bg-slate-100 border-r border-slate-200 text-sm font-bold text-slate-600 shrink-0">
                    @
                  </span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={32}
                    value={form.contact_value}
                    onChange={handleTelegramChange}
                    placeholder={channel.placeholder}
                    aria-label="Usuario de Telegram"
                    className="w-full min-w-0 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
              )}

              {form.contact_channel === "email" && (
                <input
                  type="email"
                  required
                  value={form.contact_value}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, contact_value: e.target.value.replace(/\s/g, "") }));
                    if (error) setError("");
                  }}
                  placeholder={channel.placeholder}
                  className={inputClass}
                  aria-label="Correo electrónico"
                />
              )}
            </div>
            {isPhoneChannel && (
              <p className="text-[11px] text-slate-500">
                Solo dígitos numéricos · Ej. <span className="font-mono">4141234567</span> (o <span className="font-mono">04141234567</span>).
              </p>
            )}
          </fieldset>

          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 ring-1 ring-rose-200 p-3 text-sm font-semibold text-rose-800">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 text-white font-bold shadow-md cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Generar mi turno
            </button>
            <button
              type="button"
              onClick={handleRecover}
              disabled={recovering}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl ring-1 ring-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              {recovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Ya tengo turno · recuperarlo con mi cédula
            </button>
          </div>
        </div>
      </form>

      {recovered && (
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-blue-700" /> Turnos encontrados
          </h2>
          {recovered.map((t) => (
            <button
              key={t.code}
              type="button"
              onClick={() => track(t.code)}
              className="w-full flex items-center justify-between rounded-xl ring-1 ring-slate-200 hover:ring-gov-600 px-4 py-3 text-left cursor-pointer"
            >
              <span>
                <span className="font-mono font-black text-gov-900">{t.code}</span>
                <span className="text-sm text-slate-600"> · {t.service_name}</span>
              </span>
              <StatusChip status={t.status} label={t.status_label} />
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
