export default function SectionHeading({ eyebrow, title, description, action, center = false }) {
  return (
    <div
      className={`flex flex-wrap items-end gap-4 ${
        center ? "justify-center text-center" : "justify-between"
      }`}
    >
      <div className={center ? "max-w-2xl" : "max-w-3xl"}>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm sm:text-base text-slate-600">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
