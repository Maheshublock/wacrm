"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import {
  LIBRARY_IMAGE_TYPES,
  LIBRARY_LIMITS,
  type LibraryItem,
  type LibraryKind,
} from "@/lib/library/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Add or edit one library item. `item` null = new item of `kind`. */
export function LibraryItemDialog({
  open,
  onOpenChange,
  item,
  kind,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: LibraryItem | null;
  kind: LibraryKind;
  onSaved: (item: LibraryItem) => void;
}) {
  const t = useTranslations("Library.form");
  const supabase = useMemo(() => createClient(), []);
  const { accountId, defaultCurrency } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [category, setCategory] = useState("");
  const [link, setLink] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const k = item?.kind ?? kind;
  const isFaq = k === "faq";

  useEffect(() => {
    if (!open) return;
    setTitle(item?.title ?? "");
    setBody(item?.body ?? "");
    setPrice(item?.price != null ? String(item.price) : "");
    setCurrency(item?.currency ?? defaultCurrency);
    setPriceNote(item?.price_note ?? "");
    setCategory(item?.category ?? "");
    setLink(item?.link_url ?? "");
    setImageUrl(item?.image_url ?? null);
    setPendingImage(null);
    setActive(item?.is_active ?? true);
  }, [open, item, defaultCurrency]);

  useEffect(() => {
    if (!pendingImage) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(pendingImage);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingImage]);

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!(LIBRARY_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error(t("imageWrongType"));
      return;
    }
    if (file.size > LIBRARY_LIMITS.imageBytes) {
      toast.error(t("imageTooBig"));
      return;
    }
    setPendingImage(file);
  }

  async function save() {
    if (!title.trim()) {
      toast.error(isFaq ? t("questionRequired") : t("nameRequired"));
      return;
    }
    if (isFaq && !body.trim()) {
      toast.error(t("answerRequired"));
      return;
    }
    setSaving(true);
    try {
      let nextImage = imageUrl;
      if (pendingImage && accountId) {
        const ext = pendingImage.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${accountId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("library")
          .upload(path, pendingImage, { cacheControl: "3600", contentType: pendingImage.type });
        if (upErr) throw new Error(t("imageUploadFailed", { message: upErr.message }));
        nextImage = supabase.storage.from("library").getPublicUrl(path).data.publicUrl;
      }

      const payload = {
        kind: k,
        title,
        body,
        price: isFaq || price.trim() === "" ? null : price,
        currency: isFaq ? null : currency,
        price_note: isFaq ? null : priceNote,
        category,
        link_url: link,
        image_url: isFaq ? null : nextImage,
        is_active: active,
      };
      const res = await fetch(item ? `/api/library/${item.id}` : "/api/library", {
        method: item ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || t("saveFailed"));
      if (json.aiSynced === false) toast.warning(t("aiSyncFailed"));
      else toast.success(t("saved"));
      onSaved(json.item as LibraryItem);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  const shownImage = preview ?? imageUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-popover sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-popover-foreground">
            {item ? t(`editTitle.${k}`) : t(`newTitle.${k}`)}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">{t("aiNote")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="lib-title">{isFaq ? t("question") : t("name")}</Label>
            <Input
              id="lib-title"
              value={title}
              maxLength={LIBRARY_LIMITS.title}
              placeholder={t(`titlePlaceholder.${k}`)}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lib-body">{isFaq ? t("answer") : t("details")}</Label>
            <Textarea
              id="lib-body"
              value={body}
              rows={isFaq ? 4 : 5}
              maxLength={LIBRARY_LIMITS.body}
              placeholder={t(`bodyPlaceholder.${k}`)}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          {!isFaq && (
            <div className="grid gap-3 sm:grid-cols-[1fr_90px_1fr]">
              <div className="space-y-1.5">
                <Label htmlFor="lib-price">{t("price")}</Label>
                <Input
                  id="lib-price"
                  inputMode="decimal"
                  value={price}
                  placeholder="45000"
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lib-currency">{t("currency")}</Label>
                <Input
                  id="lib-currency"
                  value={currency}
                  maxLength={3}
                  className="uppercase"
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lib-note">{t("priceNote")}</Label>
                <Input
                  id="lib-note"
                  value={priceNote}
                  maxLength={LIBRARY_LIMITS.priceNote}
                  placeholder={t("priceNotePlaceholder")}
                  onChange={(e) => setPriceNote(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lib-category">{t("category")}</Label>
              <Input
                id="lib-category"
                value={category}
                maxLength={LIBRARY_LIMITS.category}
                placeholder={t("categoryPlaceholder")}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lib-link">{t("link")}</Label>
              <Input
                id="lib-link"
                value={link}
                placeholder="https://"
                onChange={(e) => setLink(e.target.value)}
              />
            </div>
          </div>

          {!isFaq && (
            <div className="space-y-1.5">
              <Label>{t("photo")}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {shownImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={shownImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageUp className="size-5 text-muted-foreground" />
                  )}
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept={LIBRARY_IMAGE_TYPES.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImageUp className="size-4" />
                  {shownImage ? t("changePhoto") : t("addPhoto")}
                </Button>
                {shownImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPendingImage(null);
                      setImageUrl(null);
                    }}
                  >
                    <Trash2 className="size-4" />
                    {t("removePhoto")}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{t("photoHint")}</p>
            </div>
          )}

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
            <span>
              <span className="block text-sm font-medium text-foreground">{t("active")}</span>
              <span className="block text-xs text-muted-foreground">{t("activeHint")}</span>
            </span>
            <Switch checked={active} onCheckedChange={setActive} />
          </label>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t("saving")}
              </>
            ) : (
              t("save")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
