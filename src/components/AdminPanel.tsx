"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { fetchNews, fetchStats, type News, type StatsResponse } from "@/lib/api";
import {
  SearchIcon, RefreshIcon,
  LayoutDashboardIcon, ListIcon, NewspaperIcon, StarIcon,
  BuildingIcon, TagIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AdminGate } from "@/components/admin/AdminGate";
import { CollectionAdmin } from "@/components/admin/CollectionAdmin";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}

// ─── Stat Card ────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, accent = false }: {
  label: string; value: number | string; icon: React.ComponentType<{ className?: string }>; accent?: boolean;
}) {
  return (
    <div className={cn(
      "flex items-center gap-4 rounded-xl border border-border bg-card p-5",
      accent && "border-primary/30 bg-primary/5"
    )}>
      <div className={cn("flex size-11 items-center justify-center rounded-lg", accent ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground tabular-nums">{value}</p>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  return <AdminGate>{(token) => <><NewsOverview /><CollectionAdmin token={token} /></>}</AdminGate>;
}

// ─── Noticias (solo lectura: las publica el recolector) ───────

function NewsOverview() {
  const [news, setNews] = useState<News[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetchNews({ limit: 100 }),
      fetchStats(),
    ])
      .then(([n, s]) => { setNews(n); setStats(s); })
      .catch(() => toast.error("Error al cargar datos. Verifica que el backend esté corriendo."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);


  const filtered = search
    ? news.filter((n) => n.title.toLowerCase().includes(search.toLowerCase()) || n.university.toLowerCase().includes(search.toLowerCase()))
    : news;

  return (
    <div className="mx-auto max-w-screen-xl px-6 py-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-normal text-foreground">Panel de Administración</h1>
        <p className="mt-1 text-sm text-muted-foreground">Estado del portal. Las noticias las extrae y publica el recolector automáticamente.</p>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="mb-6">
          <TabsTrigger value="dashboard">
            <LayoutDashboardIcon data-icon="inline-start" className="size-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="news">
            <ListIcon data-icon="inline-start" className="size-4" />
            Noticias ({news.length})
          </TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard">
          {loading || !stats ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array(4).fill(null).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total noticias" value={stats.total_news} icon={NewspaperIcon} accent />
              <StatCard label="Categorías" value={Object.keys(stats.categories).length} icon={TagIcon} />
              <StatCard label="Universidades" value={stats.universities.length} icon={BuildingIcon} />
              <StatCard label="Destacadas" value={stats.featured_count} icon={StarIcon} />
            </div>
          )}

          {stats && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {/* Categories breakdown */}
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <TagIcon className="size-4" />
                  Por categoría
                </h3>
                <div className="flex flex-col gap-2">
                  {Object.entries(stats.categories)
                    .sort(([, a], [, b]) => b - a)
                    .map(([cat, count]) => (
                      <div key={cat} className="flex items-center gap-3">
                        <span className="min-w-[120px] text-sm text-foreground truncate">{cat}</span>
                        <div className="flex-1 overflow-hidden rounded-full bg-muted h-1.5">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${(count / stats.total_news) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground tabular-nums w-6 text-right">{count}</span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Universities */}
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <BuildingIcon className="size-4" />
                  Universidades
                </h3>
                <div className="flex flex-col gap-1.5">
                  {stats.universities.map((u) => (
                    <div key={u} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/40 transition-colors">
                      <div className="size-2 rounded-full bg-primary flex-shrink-0" />
                      <span className="text-sm text-foreground">{u}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* News Table Tab */}
        <TabsContent value="news">
          <div className="mb-4 flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Buscar en noticias..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button variant="outline" size="icon" onClick={load} title="Actualizar">
              <RefreshIcon className="size-4" />
            </Button>
          </div>

          {loading ? (
            <div className="flex flex-col gap-2">
              {Array(5).fill(null).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
            </div>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden">
              <ScrollArea className="max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Título</th>
                      <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">Categoría</th>
                      <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">Universidad</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-sm text-muted-foreground">
                          {search ? "No se encontraron noticias." : "No hay noticias aún."}
                        </td>
                      </tr>
                    ) : (
                      filtered.map((n) => (
                        <tr key={n.id} className="transition-colors hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {n.is_featured && <StarIcon className="size-3 text-[oklch(var(--gold)/1)] flex-shrink-0" />}
                              <span className="font-medium text-foreground line-clamp-1 max-w-[200px] lg:max-w-[320px]">{n.title}</span>
                            </div>
                          </td>
                          <td className="hidden px-4 py-3 sm:table-cell">
                            <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{n.category}</span>
                          </td>
                          <td className="hidden px-4 py-3 text-muted-foreground md:table-cell truncate max-w-[160px]">{n.university}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {formatDate(n.published_at ?? n.created_at)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </ScrollArea>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
