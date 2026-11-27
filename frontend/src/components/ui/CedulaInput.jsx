import { useEffect, useState } from "react";

function parseCedula(raw = "") {
  const cleaned = String(raw || "").trim().toUpperCase();
  const prefixMatch = cleaned.match(/^([VE])/);
  const digits = cleaned.replace(/\D/g, "").slice(0, 9);
  return {
    prefix: prefixMatch ? prefixMatch[1] : null,
    digits,
  };
}

/**
 * Campo estandarizado de cédula venezolana:
 * - Botón selector V (Venezolano) / E (Extranjero)
 * - Input estrictamente numérico (bloquea letras y símbolos al escribir y pegar)
 * - Emite "" si no hay dígitos o "V-12345678" / "E-12345678"
 */
export default function CedulaInput({
  id,
  value = "",
  onChange,
  required = false,
  placeholder = "18452910",
  ringClass = "ring-slate-300 focus-within:ring-gov-600",
  className = "",
}) {
  const parsed = parseCedula(value);
  const [prefix, setPrefix] = useState(parsed.prefix || "V");

  useEffect(() => {
    const next = parseCedula(value);
    if (next.prefix && next.prefix !== prefix) {
      setPrefix(next.prefix);
    }
  }, [value]);

  const digits = parsed.digits;

  function emit(nextPrefix, nextDigits) {
    const cleanDigits = String(nextDigits || "").replace(/\D/g, "").slice(0, 9);
    onChange(cleanDigits ? `${nextPrefix}-${cleanDigits}` : "");
  }

  function handleSelectPrefix(nextPrefix) {
    setPrefix(nextPrefix);
    if (digits) {
      emit(nextPrefix, digits);
    }
  }

  function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length === 1 && !/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  }

  function handleChange(event) {
    const raw = event.target.value;
    const onlyDigits = raw.replace(/\D/g, "").slice(0, 9);
    emit(prefix, onlyDigits);
  }

  function handlePaste(event) {
    const pasted = event.clipboardData?.getData("text") || "";
    const next = parseCedula(pasted);
    event.preventDefault();
    const targetPrefix = next.prefix || prefix;
    if (next.prefix) setPrefix(next.prefix);
    emit(targetPrefix, next.digits);
  }

  return (
    <div
      className={`flex items-stretch rounded-xl bg-white ring-1 focus-within:ring-2 overflow-hidden transition ${ringClass} ${className}`}
    >
      <div
        role="group"
        aria-label="Tipo de documento: Venezolano o Extranjero"
        className="flex items-center gap-0.5 p-1 bg-slate-100 border-r border-slate-200 shrink-0"
      >
        {[
          { code: "V", label: "Venezolano (V)" },
          { code: "E", label: "Extranjero (E)" },
        ].map((opt) => {
          const active = prefix === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              title={opt.label}
              aria-label={opt.label}
              aria-pressed={active}
              onClick={() => handleSelectPrefix(opt.code)}
              className={`w-7 h-7 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                active
                  ? "bg-gov-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-white hover:text-gov-900"
              }`}
            >
              {opt.code}
            </button>
          );
        })}
      </div>

      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        minLength={required ? 5 : undefined}
        pattern="[0-9]{5,9}"
        title="Ingresa solo números (entre 5 y 9 dígitos)"
        value={digits}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        onPaste={handlePaste}
        placeholder={placeholder}
        className="w-full min-w-0 px-3 py-2 text-sm font-mono tracking-wide text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
      />
    </div>
  );
}
