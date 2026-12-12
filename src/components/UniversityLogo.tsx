import { useState } from "react";
import { universityLogo } from "@/lib/university-logos";

function initials(name: string): string {
  return name.split(/\s+/).filter(word => word.length > 3 || /^[A-ZÁÉÍÓÚ]/.test(word)).map(word => word[0]).join("").slice(0, 4).toUpperCase();
}

/** Logo oficial de la universidad, o sus iniciales si no hay logo o no carga. */
export default function UniversityLogo({ name, className }: { name: string; className: string }) {
  const logo = universityLogo(name);
  const [broken, setBroken] = useState(false);
  return logo && !broken ? (
    <img src={logo.src} alt={`Logo de ${name}`} loading="lazy" onError={() => setBroken(true)} className={className} />
  ) : (
    <span className="font-display text-4xl font-bold text-muted-foreground">{initials(name)}</span>
  );
}
