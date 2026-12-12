import { useEffect, useState } from "react";
import { fetchUniversities, type University } from "@/lib/api";
import { universityLogo } from "@/lib/university-logos";
import UniversityLogo from "@/components/UniversityLogo";

/** Portada: universidades de las que se recopilan noticias; al elegir una se filtran sus noticias. */
export default function UniversitiesSection({ selected, onSelect }: { selected: string; onSelect: (name: string) => void }) {
  const [universities, setUniversities] = useState<University[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetchUniversities(controller.signal).then(setUniversities).catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (universities.length === 0) return null;

  return (
    <section aria-labelledby="universidades-recopiladas" className="mt-12 border-t-2 border-foreground pt-6">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-black uppercase tracking-widest text-[#D8232A]">Fuentes oficiales</p>
          <h2 id="universidades-recopiladas" className="font-display text-2xl font-bold">Universidades donde recopilamos noticias</h2>
          <p className="mt-1 text-sm text-muted-foreground">{universities.length} universidades. Las noticias se obtienen del sitio oficial de cada una.</p>
        </div>
        <a href="/universidades" className="text-sm font-semibold text-[#D8232A] hover:underline">Ver sus sitios oficiales →</a>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {universities.map(university => {
          const logo = universityLogo(university.name);
          const current = selected === university.name;
          return (
            <li key={university.id}>
              <button
                type="button"
                aria-pressed={current}
                onClick={() => { onSelect(current ? "" : university.name); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`flex h-full w-full items-center gap-3 border bg-card p-3 text-left transition-colors hover:border-[#D8232A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${current ? "border-[#D8232A]" : "border-border"}`}
              >
                <span className={`flex size-12 shrink-0 items-center justify-center p-1 [&_span]:text-sm ${logo?.dark ? "bg-[#1f2a37]" : "bg-muted/40"}`}>
                  <UniversityLogo name={university.name} className="size-full object-contain" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug">{university.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {university.active === false ? "En preparación" : `${university.news_count} ${university.news_count === 1 ? "noticia" : "noticias"}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
