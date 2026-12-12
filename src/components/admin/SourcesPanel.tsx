import { useCallback, useEffect, useState } from "react";
import { collectorStatus, listSources, patchSource, type CollectorStatusView, type SourceConfig } from "@/lib/admin-api";
import { Button } from "@/components/ui/button";

// Las universidades y fuentes vienen del catálogo configurado en el backend; aquí solo se pausan o activan.
export function SourcesPanel({ token }: { token: string }) {
  const [sources, setSources] = useState<SourceConfig[]>([]);
  const [status, setStatus] = useState<CollectorStatusView | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [rows, collector] = await Promise.all([listSources(token), collectorStatus(token)]);
      setSources(rows); setStatus(collector);
    } catch (err) { setMsg(err instanceof Error ? err.message : "No se pudieron cargar las fuentes"); }
  }, [token]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  async function toggle(source: SourceConfig, change: { enabled: boolean } | { auto_publish: boolean }, done: string) {
    setBusy(true); setMsg("");
    try {
      await patchSource(source.id, change, source.revision, token);
      await refresh();
      setMsg(done);
    } catch (err) { setMsg(err instanceof Error ? err.message : "No se pudo cambiar la fuente"); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold">Fuentes Universitarias</h2>
        <p className="text-sm text-muted-foreground">
          Recolector: {status ? status.stale ? "sin contacto reciente" : "activo" : "estado desconocido"} · En cola: {status?.queue_size ?? "—"}
        </p>
      </div>

      {msg ? <p role="status" className="mb-4 rounded bg-primary/10 p-2 text-sm text-primary">{msg}</p> : null}

      <div className="space-y-3">
        {sources.length === 0 ? (
          <p className="rounded border border-dashed border-border p-6 text-center text-muted-foreground">No hay fuentes configuradas.</p>
        ) : null}
        {sources.map((source) => (
          <article key={source.id} className="rounded border border-border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-lg">{source.university_name}</p>
                <p className="text-sm text-muted-foreground">{source.start_url}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-muted px-2 py-1">{source.enabled ? "Activa" : "Inactiva"}</span>
                  <span className="rounded-full bg-muted px-2 py-1">{source.auto_publish ? "Auto-publicación" : "Sin auto-publicación"}</span>
                  <span className="rounded-full bg-muted px-2 py-1">{source.validated_revision === source.revision ? "Validada" : "Sin validar"}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={busy || (!source.enabled && source.validated_revision !== source.revision)}
                  onClick={() => void toggle(source, { enabled: !source.enabled }, source.enabled ? "Fuente pausada." : "Fuente activada.")}>
                  {source.enabled ? "Pausar" : "Activar"}
                </Button>
                <Button size="sm" variant="outline" disabled={busy}
                  onClick={() => void toggle(source, { auto_publish: !source.auto_publish }, source.auto_publish ? "Auto-publicación desactivada." : "Auto-publicación activada.")}>
                  {source.auto_publish ? "Desactivar auto-publicación" : "Activar auto-publicación"}
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
