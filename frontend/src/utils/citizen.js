// Utilidades compartidas del perfil ciudadano (cabecera, carpeta y asistente)

export const DEMO_CITIZENS = [
  {
    id: "V-18452910",
    name: "María Rodríguez",
    photoUrl: "/citizens/v-18452910.svg",
    hint: "Cédula · RIF · Acta",
  },
  {
    id: "V-24891023",
    name: "Carlos Pérez",
    photoUrl: "/citizens/v-24891023.svg",
    hint: "Cédula · Cert. médico · Licencia",
  },
  {
    id: "V-12304881",
    name: "Ana Gómez",
    photoUrl: "/citizens/v-12304881.svg",
    hint: "Cédula · RIF · Título",
  },
];

export const DOC_LABELS = {
  SAIME_CEDULA_VIGENTE: "Cédula de identidad vigente",
  SAIME_CEDULA_PREVIA: "Historial de cedulación",
  SAIME_PASAPORTE_PREVIO: "Pasaporte biométrico",
  SAIME_GACETA_NAT: "Gaceta de naturalización",
  SENIAT_RIF_VIGENTE: "RIF personal activo",
  REG_CIVIL_ACTA_NAC: "Acta de nacimiento",
  SAREN_TITULO_UNIV: "Título universitario protocolizado",
  MPPEU_CERT_TITULO: "Certificación de firmas (MPPEU)",
  INTT_CERT_MEDICO_VIAL: "Certificado médico vial",
  INTT_LICENCIA_PREVIA: "Licencia de conducir",
};

/** Normaliza V18452910, 18.452.910 o V-18452910 al formato estándar V-18452910. */
export function normalizeCitizenDoc(raw = "") {
  const cleaned = String(raw).trim().toUpperCase().replace(/[.\s]/g, "");
  if (!cleaned) return "";
  if (/^[VEJPG]-\d{5,10}$/.test(cleaned)) return cleaned;
  if (/^\d{5,10}$/.test(cleaned)) return `V-${cleaned}`;
  if (/^[VEJPG]\d{5,10}$/.test(cleaned)) {
    return `${cleaned[0]}-${cleaned.slice(1)}`;
  }
  return "";
}

export function getInitials(name = "") {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return initials || "CI";
}

/** Convierte la respuesta de interoperabilidad en el perfil guardado en sesión. */
export function buildProfileFromSummary(summary) {
  return {
    id: summary.citizen_id,
    maskedId: summary.citizen_id_masked,
    name: summary.full_name,
    photoUrl: summary.photo_url || "/citizens/default.svg",
    documents: summary.verified_documents || [],
  };
}
