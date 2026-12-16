"use client";

import { useMemo, useState } from "react";
import { BookOpen, HelpCircle, Loader2, Package, Search, Wrench } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { useLibrary } from "@/hooks/use-library";
import { cn } from "@/lib/utils";
import { formatForChat, priceLine } from "@/lib/library/format";
import type { LibraryItem, LibraryKind } from "@/lib/library/types";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const KIND_ICON: Record<LibraryKind, typeof Package> = {
  product: Package,
  service: Wrench,
  faq: HelpCircle,
};

/**
 * Pick a product, service or FAQ in a chat. The chosen item's message
 * text goes into the composer, where the agent can edit it before
 * sending. Only active items are offered.
 */
export function LibraryPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (text: string, item: LibraryItem) => void;
}) {
  const t = useTranslations("Library.picker");
  const tTabs = useTranslations("Library.page.tabs");
  const { items, loading } = useLibrary(open);
  const [kind, setKind] = useState<LibraryKind | "all">("all");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => i.is_active)
      .filter((i) => kind === "all" || i.kind === kind)
      .filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.body.toLowerCase().includes(q) ||
          (i.category ?? "").toLowerCase().includes(q),
      );
  }, [items, kind, query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-popover sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-popover-foreground">
            <BookOpen className="size-4 text-primary" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "product", "service", "faq"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                kind === k
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {k === "all" ? t("all") : tTabs(k)}
            </button>
          ))}
        </div>

        <div className="max-h-80 space-y-1.5 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              {t("loading")}
            </div>
          ) : shown.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              <p>{items.length === 0 ? t("emptyLibrary") : t("noResults")}</p>
              {items.length === 0 && (
                <Link href="/library" className="mt-2 inline-block font-medium text-primary hover:underline">
                  {t("openLibrary")}
                </Link>
              )}
            </div>
          ) : (
            shown.map((item) => {
              const Icon = KIND_ICON[item.kind];
              const price = priceLine(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onPick(formatForChat(item), item);
                    onOpenChange(false);
                  }}
                  className="flex w-full items-start gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-primary-soft"
                >
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image_url} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                      <Icon className="size-4 text-muted-foreground" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{item.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {price ?? item.body}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
