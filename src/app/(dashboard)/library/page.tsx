"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { useCan } from "@/hooks/use-can";
import { useLibrary } from "@/hooks/use-library";
import { cn } from "@/lib/utils";
import { formatForChat, priceLine } from "@/lib/library/format";
import type { LibraryItem, LibraryKind } from "@/lib/library/types";
import { LibraryItemDialog } from "@/components/library/library-item-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const KIND_ICON: Record<LibraryKind, typeof Package> = {
  product: Package,
  service: Wrench,
  faq: HelpCircle,
};

export default function LibraryPage() {
  const t = useTranslations("Library.page");
  const canEdit = useCan("send-messages");
  const { items, loading, error, setItems } = useLibrary();
  const [kind, setKind] = useState<LibraryKind>("product");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<LibraryKind, number> = { product: 0, service: 0, faq: 0 };
    for (const i of items) c[i.kind]++;
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => i.kind === kind)
      .filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.body.toLowerCase().includes(q) ||
          (i.category ?? "").toLowerCase().includes(q),
      );
  }, [items, kind, query]);

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  function upsert(saved: LibraryItem) {
    setItems((prev) => {
      const rest = prev.filter((i) => i.id !== saved.id);
      return [...rest, saved].sort((a, b) => a.title.localeCompare(b.title));
    });
  }

  async function remove(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/library/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success(t("deleted"));
    } catch {
      toast.error(t("deleteFailed"));
    } finally {
      setDeleting(null);
      setConfirmDelete(null);
    }
  }

  async function copy(item: LibraryItem) {
    try {
      await navigator.clipboard.writeText(formatForChat(item));
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <div className="mx-auto max-w-6xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-bold text-foreground">
            <BookOpen className="size-6 text-primary" />
            {t("title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("description")}</p>
        </div>
        {canEdit && (
          <Button onClick={openNew}>
            <Plus className="size-4" />
            {t(`add.${kind}`)}
          </Button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={kind} onValueChange={(v) => setKind(v as LibraryKind)}>
          <TabsList>
            {(["product", "service", "faq"] as LibraryKind[]).map((k) => {
              const Icon = KIND_ICON[k];
              return (
                <TabsTrigger key={k} value={k}>
                  <Icon className="mr-1.5 size-4" />
                  {t(`tabs.${k}`)}
                  <span className="ml-1.5 rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground">
                    {counts[k]}
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          {t("loading")}
        </div>
      ) : error ? (
        <p className="py-20 text-center text-sm text-destructive">{error}</p>
      ) : shown.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-border py-16 text-center">
          {(() => {
            const Icon = KIND_ICON[kind];
            return <Icon className="size-8 text-muted-foreground" />;
          })()}
          <p className="mt-3 font-medium text-foreground">
            {query ? t("noResults") : t(`empty.${kind}`)}
          </p>
          {!query && <p className="mt-1 max-w-md text-sm text-muted-foreground">{t(`emptyHint.${kind}`)}</p>}
          {!query && canEdit && (
            <Button className="mt-4" onClick={openNew}>
              <Plus className="size-4" />
              {t(`add.${kind}`)}
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item) => {
            const price = priceLine(item);
            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-xl border border-border bg-card",
                  !item.is_active && "opacity-60",
                )}
              >
                {item.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image_url} alt="" className="h-36 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold leading-snug text-foreground">{item.title}</p>
                    {!item.is_active && (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                        {t("hidden")}
                      </span>
                    )}
                  </div>
                  {price && <p className="text-sm font-semibold text-primary">{price}</p>}
                  {item.body && (
                    <p className="line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{item.body}</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs text-muted-foreground">
                    {item.category && (
                      <span className="rounded-md border border-border px-1.5 py-0.5">{item.category}</span>
                    )}
                    {item.link_url && (
                      <a
                        href={item.link_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        <ExternalLink className="size-3" />
                        {t("link")}
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 border-t border-border px-2 py-1.5">
                  <Button variant="ghost" size="sm" onClick={() => copy(item)}>
                    <Copy className="size-3.5" />
                    {t("copy")}
                  </Button>
                  {canEdit && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditing(item);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                        {t("edit")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn("ml-auto", confirmDelete === item.id && "text-destructive")}
                        disabled={deleting === item.id}
                        onClick={() =>
                          confirmDelete === item.id ? void remove(item.id) : setConfirmDelete(item.id)
                        }
                        onBlur={() => setConfirmDelete((c) => (c === item.id ? null : c))}
                      >
                        {deleting === item.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                        {confirmDelete === item.id ? t("confirmDelete") : t("delete")}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LibraryItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        kind={kind}
        onSaved={upsert}
      />
    </div>
  );
}
