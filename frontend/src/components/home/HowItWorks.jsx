import { ClipboardList, Network, QrCode, Search } from "lucide-react";
import SectionHeading from "../ui/SectionHeading.jsx";

const STEPS = [
  {
    icon: Search,
    title: "Encuentra tu trámite",
    text: "Búscalo por nombre o entra directo a la ventanilla del organismo.",
  },
  {
    icon: ClipboardList,
    title: "Responde “Mi Caso Exacto”",
    text: "2 a 4 preguntas descartan los requisitos que no te aplican.",
  },
  {
    icon: Network,
    title: "El Estado valida por ti",
    text: "Con tu cédula verificamos lo que SAIME, SENIAT o Registro Civil ya tienen.",
  },
  {
    icon: QrCode,
    title: "Llega con tu QR",
    text: "Pre-carga tus documentos y descarga tu comprobante en PDF.",
  },
];

export default function HowItWorks() {
  return (
    <section className="space-y-8">
      <SectionHeading
        center
        eyebrow="Cómo funciona"
        title="Tu trámite en 4 pasos"
        description="Una sola ruta, desde la consulta hasta la taquilla, sin carteleras desactualizadas."
      />

      <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, text }, index) => (
          <li
            key={title}
            className="relative bg-white rounded-3xl ring-1 ring-slate-200 p-6 shadow-sm hover:shadow-md transition"
          >
            <span className="absolute top-5 right-6 text-5xl font-extrabold text-slate-100 select-none">
              {index + 1}
            </span>
            <div className="relative w-12 h-12 rounded-2xl bg-gov-900 text-white flex items-center justify-center shadow-md">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="relative mt-5 font-bold text-slate-900">{title}</h3>
            <p className="relative mt-1.5 text-sm text-slate-600">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
