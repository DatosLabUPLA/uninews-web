import { useEffect, useState } from "react";
import UniversityLogo from "@/components/UniversityLogo";
import { fetchUniversities, type University } from "@/lib/api";
import { universityLogo } from "@/lib/university-logos";
import { NewspaperIcon } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

/** "https://dgiie.usm.cl/noticias/" → "dgiie.usm.cl/noticias" */
function listingLabel(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}

function UniversityCard({ university }: { university: University }) {
  const logo = universityLogo(university.name);
  const href = `/?universidad=${encodeURIComponent(university.name)}`;
  const sources = university.news_sources ?? (university.website ? [university.website] : []);
  const active = university.active ?? true;
  return (
    <article className="group flex flex-col border border-border bg-card p-4 transition-colors hover:border-[#D8232A]">
      <a href={href} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <div className={`mb-4 flex aspect-[16/9] items-center justify-center p-5 ${logo?.dark ? "bg-[#1f2a37]" : "bg-muted/40"}`}>
          <UniversityLogo name={university.name} className="h-24 w-full object-contain sm:h-28" />
        </div>
        <h2 className="font-display text-xl font-bold leading-snug group-hover:text-[#D8232A]">{university.name}</h2>
      </a>
      <div className="mt-3 text-xs">
        <p className="mb-1 font-bold uppercase tracking-wider text-muted-foreground">
          {sources.length === 1 ? "Fuente oficial" : "Fuentes oficiales"}
          {active ? null : <span className="ml-2 normal-case tracking-normal text-amber-700">· en preparación</span>}
        </p>
        <ul className="space-y-0.5">
          {sources.map(url => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-foreground underline-offset-2 hover:text-[#D8232A] hover:underline">
                {listingLabel(url)} ↗
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto pt-3">
        <p className="flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground">
          <NewspaperIcon className="size-3.5" />
          {university.news_count === 0 ? "Aún sin noticias publicadas" : `${university.news_count} ${university.news_count === 1 ? "noticia" : "noticias"}`}
          <a href={href} className="ml-auto font-semibold text-[#D8232A] hover:underline">Ver noticias →</a>
        </p>
      </div>
    </article>
  );
}

export default function UniversitiesPage() {
  const [universities, setUniversities] = useState<University[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchUniversities(controller.signal)
      .then(items => { setUniversities(items); setError(null); })
      .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "No se pudieron cargar las universidades."); });
    return () => controller.abort();
  }, [attempt]);

  const load = () => { setError(null); setUniversities(null); setAttempt(value => value + 1); };

  return (
    <main className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6">
      <div className="mb-8 border-b-4 border-foreground pb-4">
        <p className="mb-1 text-xs font-black uppercase tracking-widest text-[#D8232A]">Fuentes oficiales</p>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Universidades</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Instituciones cuyas noticias recopila UniNews, directamente desde el sitio oficial de cada una.
          {universities ? ` ${universities.length} universidades.` : null}
        </p>
      </div>
      {error ? (
        <div role="alert" className="mb-6 border border-destructive/40 bg-destructive/5 p-4 text-sm">{error} <Button variant="link" onClick={() => void load()}>Reintentar</Button></div>
      ) : universities === null ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-64 rounded-none" />)}</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {universities.map(university => <UniversityCard key={university.id} university={university} />)}
        </div>
      )}
    </main>
  );
}
