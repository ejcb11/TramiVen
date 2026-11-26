import { useEffect, useState } from "react";
import { getInitials } from "../../utils/citizen.js";

export default function CitizenPhoto({
  photoUrl,
  name,
  className = "w-10 h-10 rounded-xl",
  fallbackClassName = "bg-yellow-400 text-gov-950 text-sm font-extrabold",
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name ? `Foto cédula de ${name}` : "Foto ciudadano"}
        onError={() => setFailed(true)}
        className={`${className} object-cover bg-white shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${className} ${fallbackClassName} inline-flex items-center justify-center shrink-0`}
    >
      {getInitials(name)}
    </span>
  );
}
