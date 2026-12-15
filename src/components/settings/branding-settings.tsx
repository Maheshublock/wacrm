"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ImageUp, Loader2, Paintbrush, RotateCcw, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import {
  BRAND_COLOR_PRESETS,
  BRAND_LOGO_MAX_BYTES,
  BRAND_LOGO_TYPES,
  BRAND_NAME_MAX,
  BRAND_TAGLINE_MAX,
  brandCssVars,
  normalizeHex,
  resolveBranding,
} from "@/lib/branding";
import { BrandLockup } from "@/components/brand/account-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SettingsPanelHead } from "./settings-panel-head";

/**
 * Settings → Branding (white-label). Admins+ set the account's name,
 * tagline, logo and brand colour; everyone in the account then sees
 * them in the app. Writes go straight to `accounts.brand_*` (the
 * `accounts_update` RLS policy limits that to admins+), and logos to
 * the public `branding/{account_id}/…` storage bucket (migration 062).
 */
export function BrandingSettings() {
  const supabase = useMemo(() => createClient(), []);
  const { accountId, account, canEditSettings, profileLoading, refreshProfile } =
    useAuth();
  const t = useTranslations("Settings.branding");

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [colorText, setColorText] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [pendingLogo, setPendingLogo] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Seed the form from the saved account, and again after each save.
  useEffect(() => {
    setName(account?.brand_name ?? "");
    setTagline(account?.brand_tagline ?? "");
    setColorText(account?.brand_color ?? "");
    setLogoUrl(account?.brand_logo_url ?? null);
    setPendingLogo(null);
  }, [account]);

  // Object URL for the not-yet-uploaded logo preview.
  useEffect(() => {
    if (!pendingLogo) {
      setPendingPreview(null);
      return;
    }
    const url = URL.createObjectURL(pendingLogo);
    setPendingPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingLogo]);

  const color = normalizeHex(colorText);
  const colorInvalid = colorText.trim() !== "" && !color;
  const disabled = !canEditSettings || profileLoading || saving;

  const preview = resolveBranding({
    brand_name: name,
    brand_tagline: tagline,
    brand_logo_url: pendingPreview ?? logoUrl,
    brand_color: color,
  });
  // A blob: preview URL is not http(s), so resolveBranding drops it;
  // put it back for the on-screen preview only.
  if (pendingPreview) preview.logoUrl = pendingPreview;
  const previewVars = color ? brandCssVars(color) : null;

  const dirty =
    (account?.brand_name ?? "") !== name.trim() ||
    (account?.brand_tagline ?? "") !== tagline.trim() ||
    (account?.brand_color ?? "") !== (color ?? "") ||
    (account?.brand_logo_url ?? null) !== logoUrl ||
    pendingLogo !== null;

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!(BRAND_LOGO_TYPES as readonly string[]).includes(file.type)) {
      toast.error(t("logoWrongType"));
      return;
    }
    if (file.size > BRAND_LOGO_MAX_BYTES) {
      toast.error(t("logoTooBig"));
      return;
    }
    setPendingLogo(file);
  }

  async function save(values: {
    name: string | null;
    tagline: string | null;
    color: string | null;
    logoUrl: string | null;
    upload: File | null;
  }) {
    if (!accountId) return;
    setSaving(true);
    try {
      let nextLogo = values.logoUrl;
      if (values.upload) {
        const ext =
          values.upload.type === "image/svg+xml"
            ? "svg"
            : values.upload.name.split(".").pop()?.toLowerCase() || "png";
        const path = `${accountId}/logo-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("branding")
          .upload(path, values.upload, {
            cacheControl: "3600",
            upsert: true,
            contentType: values.upload.type,
          });
        if (upErr) throw new Error(t("logoUploadFailed", { message: upErr.message }));
        nextLogo = supabase.storage.from("branding").getPublicUrl(path).data.publicUrl;
      }

      const { error } = await supabase
        .from("accounts")
        .update({
          brand_name: values.name,
          brand_tagline: values.tagline,
          brand_color: values.color,
          brand_logo_url: nextLogo,
        })
        .eq("id", accountId);
      if (error) throw new Error(t("saveFailed"));

      await refreshProfile();
      toast.success(t("saveSuccess"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  function handleSave() {
    if (colorInvalid) {
      toast.error(t("colorInvalid"));
      return;
    }
    void save({
      name: name.trim().slice(0, BRAND_NAME_MAX) || null,
      tagline: tagline.trim().slice(0, BRAND_TAGLINE_MAX) || null,
      color,
      logoUrl,
      upload: pendingLogo,
    });
  }

  function handleReset() {
    void save({ name: null, tagline: null, color: null, logoUrl: null, upload: null });
  }

  return (
    <section className="max-w-3xl animate-in fade-in-50 duration-200">
      <SettingsPanelHead title={t("title")} description={t("description")} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Paintbrush className="size-4 text-primary" />
              {t("cardTitle")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {t("cardDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-2">
              <Label htmlFor="brand-name">{t("nameLabel")}</Label>
              <Input
                id="brand-name"
                value={name}
                maxLength={BRAND_NAME_MAX}
                placeholder={BRAND.company}
                onChange={(e) => setName(e.target.value)}
                disabled={disabled}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="brand-tagline">{t("taglineLabel")}</Label>
              <Input
                id="brand-tagline"
                value={tagline}
                maxLength={BRAND_TAGLINE_MAX}
                placeholder={BRAND.tagline}
                onChange={(e) => setTagline(e.target.value)}
                disabled={disabled}
              />
            </div>

            <div className="grid gap-2">
              <Label>{t("logoLabel")}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-muted">
                  {pendingPreview || logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pendingPreview ?? logoUrl ?? ""}
                      alt=""
                      className="h-12 w-12 rounded-lg object-contain"
                    />
                  ) : (
                    <ImageUp className="size-5 text-muted-foreground" />
                  )}
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept={BRAND_LOGO_TYPES.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  disabled={disabled}
                >
                  <ImageUp className="size-4" />
                  {pendingPreview || logoUrl ? t("logoChange") : t("logoUpload")}
                </Button>
                {(pendingPreview || logoUrl) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPendingLogo(null);
                      setLogoUrl(null);
                    }}
                    disabled={disabled}
                  >
                    <Trash2 className="size-4" />
                    {t("logoRemove")}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{t("logoHint")}</p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="brand-color">{t("colorLabel")}</Label>
              <div className="flex flex-wrap items-center gap-2">
                {BRAND_COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColorText(c)}
                    disabled={disabled}
                    aria-label={c}
                    aria-pressed={color === c}
                    className="flex size-7 items-center justify-center rounded-full border border-border disabled:opacity-60"
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="size-3.5 text-white" />}
                  </button>
                ))}
                <input
                  type="color"
                  aria-label={t("colorPicker")}
                  value={color ?? BRAND.colors.teal}
                  onChange={(e) => setColorText(e.target.value)}
                  disabled={disabled}
                  className="size-7 cursor-pointer rounded-full border border-border bg-transparent p-0 disabled:opacity-60"
                />
                <Input
                  id="brand-color"
                  value={colorText}
                  placeholder={t("colorPlaceholder")}
                  onChange={(e) => setColorText(e.target.value)}
                  disabled={disabled}
                  aria-invalid={colorInvalid}
                  className={cn("w-32 font-mono", colorInvalid && "border-destructive")}
                />
              </div>
              <p className={cn("text-xs", colorInvalid ? "text-destructive" : "text-muted-foreground")}>
                {colorInvalid ? t("colorInvalid") : t("colorHint")}
              </p>
            </div>

            {!canEditSettings && (
              <p className="text-xs text-muted-foreground">{t("adminOnlyHint")}</p>
            )}

            {canEditSettings && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button onClick={handleSave} disabled={disabled || !dirty || colorInvalid}>
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t("saving")}
                    </>
                  ) : (
                    t("save")
                  )}
                </Button>
                {resolveBranding(account).isCustom && (
                  <Button variant="ghost" onClick={handleReset} disabled={disabled}>
                    <RotateCcw className="size-4" />
                    {t("reset")}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live preview, styled with the colour being edited. */}
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.09em] text-muted-foreground">
            {t("preview")}
          </p>
          <div
            className="overflow-hidden rounded-xl border border-border bg-card"
            style={(previewVars ?? undefined) as React.CSSProperties | undefined}
          >
            <div className="flex h-14 items-center border-b border-border px-4">
              <BrandLockup branding={preview} />
            </div>
            <div className="space-y-2 p-4">
              <div className="rounded-lg bg-primary-soft px-3 py-2 text-sm font-medium text-primary">
                {t("previewNavActive")}
              </div>
              <div className="px-3 py-1 text-sm text-muted-foreground">
                {t("previewNavOther")}
              </div>
              <div className="pt-2">
                <span className="inline-flex rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
                  {t("previewButton")}
                </span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("previewNote")}</p>
        </div>
      </div>
    </section>
  );
}
