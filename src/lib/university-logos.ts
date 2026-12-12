/**
 * Official logos, downloaded from each university's own website (public/logos/).
 * `dark` marks logos published in white, which need a dark background.
 */
export interface UniversityLogo {
  src: string;
  dark?: boolean;
}

const LOGOS: Record<string, UniversityLogo> = {
  "pontificia universidad catolica de valparaiso": { src: "/logos/pucv.png" },
  "universidad arturo prat": { src: "/logos/unap.png", dark: true },
  "universidad austral de chile": { src: "/logos/uach.svg" },
  "universidad catolica de temuco": { src: "/logos/uct.svg" },
  "universidad catolica de la santisima concepcion": { src: "/logos/ucsc.webp" },
  "universidad de aysen": { src: "/logos/uaysen.png" },
  "universidad de concepcion": { src: "/logos/udec.webp", dark: true },
  "universidad de los lagos": { src: "/logos/ulagos.png", dark: true },
  "universidad de playa ancha": { src: "/logos/upla.png" },
  "universidad de talca": { src: "/logos/utalca.png" },
  "universidad del bio-bio": { src: "/logos/ubiobio.svg" },
  "universidad catolica del maule": { src: "/logos/ucm.svg" },
  "universidad catolica del norte": { src: "/logos/ucn.jpeg" },
  "universidad tecnica federico santa maria": { src: "/logos/usm.svg", dark: true },
  "universidad de antofagasta": { src: "/logos/uantof.svg", dark: true },
  "universidad de atacama": { src: "/logos/uda.png" },
  "universidad de magallanes": { src: "/logos/umag.png", dark: true },
  "universidad de tarapaca": { src: "/logos/uta.png", dark: true },
  // uv.cl bloquea a los bots: logo oficial 2023 tomado de Wikimedia Commons (CC BY 4.0).
  "universidad de valparaiso": { src: "/logos/uv.svg" },
  "universidad de la frontera": { src: "/logos/ufro.webp" },
  "universidad de la serena": { src: "/logos/userena.png" },
};

function key(name: string): string {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("es").replace(/\s+/g, " ").trim();
}

export function universityLogo(name: string): UniversityLogo | null {
  return LOGOS[key(name)] ?? null;
}
