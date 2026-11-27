import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  Megaphone,
  PhoneCall,
  QrCode,
  UserX,
  XCircle,
  Loader2,
} from "lucide-react";
import BackofficeLogin from "../components/backoffice/BackofficeLogin.jsx";
import { deskAction, fetchOperatorDesks } from "./api.js";
import { StatusChip } from "./ui.jsx";

const SESSION_KEY = "backoffice_session";

export default function OperatorPanel() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  });
  const [desks, setDesks] = useState([]);
  const [deskId, setDeskId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = session?.access_token;

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setDesks([]);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await fetchOperatorDesks(token);
      setDesks(data);
      setDeskId((prev) => prev ?? data[0]?.id ?? null);
    } catch (err) {
      if (err.status === 401) logout();
    }
  }, [token, logout]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [load]);

  async function run(action, body, okMessage) {
    try {
      setBusy(true);
      setError("");
      const ticket = await deskAction(token, deskId, action, body);
      setMessage(okMessage(ticket));
      await load();
    } catch (err) {
      setMessage("");
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <BackofficeLogin
        onAuthenticated={(s) => {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
          setSession(s);
        }}
      />
    );
  }

  const desk = desks.find((d) => d.id === deskId);
  const current = desk?.current;
  const btn =
    "inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gov-900">Panel de taquilla</h1>
          <p className="text-sm text-slate-600">
            {session.official.full_name} · sesión autenticada con JWT
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Cerrar sesión
        </button>
      </div>

      <div role="tablist" aria-label="Taquillas" className="flex gap-2 overflow-x-auto pb-1">
        {desks.map((d) => (
          <button
            key={d.id}
            role="tab"
            aria-selected={d.id === deskId}
            type="button"
            onClick={() => {
              setDeskId(d.id);
              setMessage("");
              setError("");
            }}
            className={`shrink-0 text-left rounded-2xl px-4 py-3 ring-2 transition cursor-pointer ${
              d.id === deskId ? "ring-gov-700 bg-blue-50" : "ring-slate-200 bg-white hover:ring-slate-300"
            }`}
          >
            <p className="text-sm font-bold text-slate-900">{d.name}</p>
            <p className="text-xs text-slate-500">
              {d.service_code} · {d.service_name}
            </p>
            <p className="text-[11px] mt-1 font-semibold text-blue-700">{d.waiting_count} en espera</p>
          </button>
        ))}
      </div>

      {!desk ? (
        <p className="text-slate-500 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Cargando taquillas…
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <section className="lg:col-span-3 rounded-3xl bg-white ring-1 ring-slate-200 shadow-md overflow-hidden">
            <div className="tricolor-bar h-1.5" />
            <div className="p-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {desk.name} · {desk.service_name}
              </p>

              {current ? (
                <div className="rounded-2xl bg-emerald-50 ring-2 ring-emerald-400 p-5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-5xl font-black text-emerald-900">{current.code}</p>
                    <StatusChip status={current.status} label={current.status_label} />
                  </div>
                  <p className="font-semibold text-slate-900">
                    {current.full_name} · {current.cedula_masked}
                  </p>
                  {current.recall_count > 0 && (
                    <p className="text-xs font-semibold text-amber-700">
                      Re-llamado {current.recall_count} vez(es)
                    </p>
                  )}
                  {current.receipt_code && (
                    <a
                      href={`/?verify=${encodeURIComponent(current.receipt_code)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-100/70 ring-1 ring-emerald-200 px-3 py-1.5 rounded-full transition"
                    >
                      <QrCode className="w-4 h-4 shrink-0" />
                      <span>
                        Pre-validado: {current.receipt_code}
                        {current.procedure_title ? ` · ${current.procedure_title}` : ""}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-5 text-center text-sm text-slate-500">
                  Ningún turno en atención. Llama al siguiente de la cola.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy || !!current}
                  onClick={() => run("call-next", null, (t) => `Llamado el turno ${t.code}.`)}
                  className={`${btn} col-span-2 bg-gov-900 hover:bg-gov-800 text-white`}
                >
                  <Megaphone className="w-4 h-4" /> Llamar siguiente
                </button>
                <button
                  type="button"
                  disabled={busy || !current}
                  onClick={() => run("recall", null, (t) => `Re-llamado el turno ${t.code}.`)}
                  className={`${btn} bg-amber-100 hover:bg-amber-200 text-amber-900 ring-1 ring-amber-300`}
                >
                  <PhoneCall className="w-4 h-4" /> Re-llamar
                </button>
                <button
                  type="button"
                  disabled={busy || !current}
                  onClick={() => run("attend", null, (t) => `Turno ${t.code} marcado como atendido.`)}
                  className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}
                >
                  <CheckCircle2 className="w-4 h-4" /> Marcar atendido
                </button>
                <button
                  type="button"
                  disabled={busy || !current}
                  onClick={() => run("absent", { cancel: false }, (t) => `Turno ${t.code} marcado como ausente.`)}
                  className={`${btn} bg-rose-100 hover:bg-rose-200 text-rose-900 ring-1 ring-rose-300`}
                >
                  <UserX className="w-4 h-4" /> Marcar ausente
                </button>
                <button
                  type="button"
                  disabled={busy || !current}
                  onClick={() => run("absent", { cancel: true }, (t) => `Turno ${t.code} cancelado.`)}
                  className={`${btn} bg-slate-100 hover:bg-slate-200 text-slate-700 ring-1 ring-slate-300`}
                >
                  <XCircle className="w-4 h-4" /> Cancelar turno
                </button>
              </div>

              {message && (
                <p role="status" className="text-sm font-semibold text-emerald-700">{message}</p>
              )}
              {error && (
                <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>
              )}
            </div>
          </section>

          <section className="lg:col-span-2 rounded-3xl bg-white ring-1 ring-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-800 mb-3">
              Cola de {desk.service_name} ({desk.waiting_count})
            </h2>
            {desk.queue_preview.length === 0 ? (
              <p className="text-sm text-slate-500">No hay turnos en espera.</p>
            ) : (
              <ol className="space-y-2">
                {desk.queue_preview.map((t, i) => (
                  <li key={t.code} className="rounded-xl bg-slate-50 ring-1 ring-slate-200 px-3 py-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-gov-900">
                        {i + 1}. {t.code}
                      </span>
                      <span className="text-[11px] text-slate-500">{t.cedula_masked}</span>
                    </div>
                    <p className="text-xs text-slate-600">{t.full_name}</p>
                    {t.procedure_title && (
                      <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                        {t.procedure_title} · {t.receipt_code}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {desk.waiting_count > desk.queue_preview.length && (
              <p className="text-xs text-slate-500 mt-3">
                … y {desk.waiting_count - desk.queue_preview.length} más.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
