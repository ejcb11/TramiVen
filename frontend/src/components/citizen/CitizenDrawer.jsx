import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Fingerprint,
  FolderLock,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import { fetchCitizenInterop } from "../../api/client.js";
import {
  DEMO_CITIZENS,
  DOC_LABELS,
  buildProfileFromSummary,
  normalizeCitizenDoc,
} from "../../utils/citizen.js";
import CitizenPhoto from "./CitizenPhoto.jsx";

export default function CitizenDrawer({ open, onClose, profile, onChangeProfile }) {
  const [docInput, setDocInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    function handleKey(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  async function activate(rawId) {
    const normalized = normalizeCitizenDoc(rawId);
    if (!normalized) {
      setError("Formato inválido. Usa V-18452910, V18452910 o solo números.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const summary = await fetchCitizenInterop(normalized);
      onChangeProfile(buildProfileFromSummary(summary));
      setDocInput("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const documents = profile?.documents || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carpeta ciudadana">
      <button
        type="button"
        aria-label="Cerrar carpeta ciudadana"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm animate-fade-in cursor-default"
      />

      <aside className="relative w-full max-w-md h-full bg-slate-50 shadow-2xl flex flex-col animate-slide-in">
        <div className="tricolor-bar h-1.5" />
        <header className="bg-gov-900 text-white px-6 py-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
              <FolderLock className="w-5 h-5 text-yellow-300" />
            </div>
            <div>
              <h2 className="font-bold text-lg leading-tight">Carpeta Ciudadana</h2>
              <p className="text-xs text-blue-200">Documentos que el Estado ya validó por ti</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {profile ? (
            <>
              {/* Credencial tipo Cédula Digital con foto carnet */}
              <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-gov-900 via-gov-800 to-blue-700 text-white p-5 shadow-lg">
                <div aria-hidden className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
                <div className="relative flex items-center gap-4">
                  <CitizenPhoto
                    photoUrl={profile.photoUrl}
                    name={profile.name}
                    className="w-20 h-24 rounded-xl ring-2 ring-white/80 shadow-md"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                      Cédula Digital · SAIME
                    </p>
                    <p className="font-extrabold text-lg leading-snug truncate">
                      {profile.name}
                    </p>
                    <p className="font-mono text-sm text-blue-100">{profile.id}</p>
                  </div>
                </div>
                <div className="relative mt-4 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    {documents.length} documentos interoperables
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeProfile(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Cerrar
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Documentos validados por el Estado
                </h3>
                {documents.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-white rounded-xl ring-1 ring-slate-200 p-4">
                    Aún no hay documentos digitalizados para esta cédula. Deberás consignar
                    los recaudos en físico o mediante pre-carga.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {documents.map((doc) => (
                      <li key={doc.doc_code} className="bg-white rounded-xl ring-1 ring-slate-200 p-4 flex gap-3">
                        <BadgeCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {DOC_LABELS[doc.doc_code] || doc.doc_code}
                            </p>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                              {doc.issuing_entity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{doc.message}</p>
                          <p className="text-[11px] font-mono text-slate-400">Ref: {doc.verification_ref}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-5 space-y-2">
              <Fingerprint className="w-8 h-8 text-blue-700" />
              <p className="font-semibold text-slate-900">Identifícate con tu cédula</p>
              <p className="text-sm text-slate-600">
                Consultaremos SAIME, SENIAT, SAREN, INTT y Registro Civil para saber qué
                documentos ya existen y no tengas que llevar copias repetidas.
              </p>
            </div>
          )}

          {/* Activar o cambiar ciudadano */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              activate(docInput);
            }}
            className="space-y-3"
          >
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500" htmlFor="citizen-doc">
              {profile ? "Cambiar de ciudadano" : "Número de cédula"}
            </label>
            <div className="flex gap-2">
              <input
                id="citizen-doc"
                type="text"
                value={docInput}
                onChange={(event) => {
                  setDocInput(event.target.value);
                  if (error) setError("");
                }}
                placeholder="Ej: V-18452910"
                className="flex-1 px-4 py-2.5 rounded-xl bg-white ring-1 ring-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={loading || !docInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Consultar
              </button>
            </div>
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-slate-500">Perfiles simulados para la demostración:</p>
              {DEMO_CITIZENS.map((citizen) => (
                <button
                  key={citizen.id}
                  type="button"
                  disabled={loading}
                  onClick={() => activate(citizen.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl ring-1 transition flex items-center justify-between gap-3 cursor-pointer ${
                    profile?.id === citizen.id
                      ? "bg-emerald-50 ring-emerald-300"
                      : "bg-white ring-slate-200 hover:ring-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CitizenPhoto
                      photoUrl={citizen.photoUrl}
                      name={citizen.name}
                      className="w-9 h-11 rounded-lg ring-1 ring-slate-200"
                    />
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {citizen.name}{" "}
                      <span className="font-mono text-xs text-blue-700 block">
                        {citizen.id}
                      </span>
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500 text-right">{citizen.hint}</span>
                </button>
              ))}
            </div>
          </form>
        </div>

        <footer className="border-t border-slate-200 bg-white px-6 py-3 text-[11px] text-slate-500 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          En los comprobantes tu cédula se muestra enmascarada (ej. V-18***910).
        </footer>
      </aside>
    </div>
  );
}
