import { useState } from "react";
import { Building2 } from "lucide-react";

const INSTITUTION_COLORS = {
  SAIME: "bg-blue-50 text-blue-800 border-blue-200",
  SENIAT: "bg-rose-50 text-rose-800 border-rose-200",
  SAREN: "bg-amber-50 text-amber-800 border-amber-200",
  INTT: "bg-indigo-50 text-indigo-800 border-indigo-200",
};

export default function InstitutionBadge({ institution }) {
  const [imgFailed, setImgFailed] = useState(false);
  const badgeStyle =
    INSTITUTION_COLORS[institution.code] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <div className="inline-flex items-center gap-2">
      {institution.logo_url && !imgFailed && (
        <img
          src={institution.logo_url}
          alt={institution.code}
          onError={() => setImgFailed(true)}
          className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5"
        />
      )}
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border ${badgeStyle}`}
      >
        {imgFailed && <Building2 className="w-3.5 h-3.5" />}
        {institution.code}
      </span>
    </div>
  );
}
