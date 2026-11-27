import { useState } from "react";
import { KeyRound, LockKeyhole, ShieldAlert } from "lucide-react";
import { loginBackoffice } from "../../api/client.js";

const DEMO_ACCOUNTS = [
  { user: "superadmin", pass: "admin2026", label: "Superadmin (Todos los entes)" },
  { user: "admin_saime", pass: "saime2026", label: "Funcionario SAIME" },
  { user: "admin_seniat", pass: "seniat2026", label: "Funcionario SENIAT" },
];

export default function BackofficeLogin({ onAuthenticated }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      const session = await loginBackoffice(username, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="max-w-md mx-auto bg-white rounded-3xl ring-1 ring-slate-200 overflow-hidden shadow-lg animate-fade-up">
      <div className="tricolor-bar h-1.5" />
      <div className="bg-gov-900 text-white p-7 text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto">
          <LockKeyhole className="w-7 h-7 text-yellow-300" />
        </div>
        <h2 className="text-xl font-extrabold">Acceso Institucional</h2>
        <p className="text-xs text-blue-200">
          Panel autenticado JWT con control de permisos por organismo (RBAC)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-7 space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 ring-1 ring-rose-200 p-3.5 flex items-center gap-2 text-xs text-rose-800 font-semibold">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Usuario institucional
          </label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ej. admin_saime"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Contraseña</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-300 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gov-900 hover:bg-gov-800 disabled:bg-slate-300 text-white text-sm font-bold shadow-sm cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          {loading ? "Verificando..." : "Ingresar al Backoffice"}
        </button>

        <div className="pt-4 border-t border-slate-100 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500">
            Perfiles institucionales de demostración:
          </p>
          <div className="grid gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.user}
                type="button"
                onClick={() => {
                  setUsername(acc.user);
                  setPassword(acc.pass);
                  setError("");
                }}
                className="text-left px-3.5 py-2.5 rounded-xl ring-1 ring-slate-200 hover:ring-blue-300 hover:bg-blue-50/50 text-xs flex items-center justify-between cursor-pointer"
              >
                <span className="font-semibold text-slate-800">{acc.label}</span>
                <span className="font-mono text-[11px] text-blue-700">
                  {acc.user}
                </span>
              </button>
            ))}
          </div>
        </div>
      </form>
    </section>
  );
}
