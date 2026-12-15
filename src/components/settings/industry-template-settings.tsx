"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, LayoutTemplate, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { TEMPLATE_LISTINGS, fillCompany, type IndustryTemplate } from "@/lib/templates";
import type { ApplyReport } from "@/lib/templates/apply";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SettingsPanelHead } from "./settings-panel-head";

/**
 * Settings → Industry template. Admins pick their industry and apply a
 * ready-made setup (fields, tags, pipelines, quick replies, AI
 * instructions). Applying only adds what's missing, so it is safe to
 * press again.
 */
export function IndustryTemplateSettings() {
  const t = useTranslations("Settings.industryTemplate");
  const { canEditSettings, branding } = useAuth();
  const [selected, setSelected] = useState<string>("travel");
  const [applying, setApplying] = useState(false);
  const [report, setReport] = useState<ApplyReport | null>(null);
  const [copied, setCopied] = useState(false);

  const listing = TEMPLATE_LISTINGS.find(
    (l) => (l.status === "ready" ? l.template.id : l.id) === selected,
  );
  const template: IndustryTemplate | null =
    listing?.status === "ready" ? listing.template : null;
  const aiText = template ? fillCompany(template.aiInstructions, branding.name) : "";

  async function apply() {
    if (!template) return;
    setApplying(true);
    setReport(null);
    try {
      const res = await fetch("/api/templates/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: template.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || t("applyFailed"));
      setReport(json.report as ApplyReport);
      toast.success(t("applySuccess"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("applyFailed"));
    } finally {
      setApplying(false);
    }
  }

  async function copyAi() {
    try {
      await navigator.clipboard.writeText(aiText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <section className="max-w-4xl animate-in fade-in-50 duration-200">
      <SettingsPanelHead title={t("title")} description={t("description")} />

      {/* Industry cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATE_LISTINGS.map((l) => {
          const id = l.status === "ready" ? l.template.id : l.id;
          const name = l.status === "ready" ? l.template.name : l.name;
          const description = l.status === "ready" ? l.template.description : l.description;
          const ready = l.status === "ready";
          const active = id === selected;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelected(id);
                setReport(null);
              }}
              aria-pressed={active}
              className={cn(
                "flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors",
                active
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-card hover:border-primary-soft-2 hover:bg-card-2",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{name}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    ready ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {ready ? t("ready") : t("comingSoon")}
                </span>
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
            </button>
          );
        })}
      </div>

      {!template && (
        <p className="mt-6 text-sm text-muted-foreground">{t("plannedNote")}</p>
      )}

      {template && (
        <div className="mt-6 grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <LayoutTemplate className="size-4 text-primary" />
                {t("whatItAdds", { name: template.name })}
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {t("safeNote")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <Group title={t("fields", { count: template.fields.length })}>
                {template.fields.map((f) => (
                  <Chip key={f}>{f}</Chip>
                ))}
              </Group>
              <Group title={t("tags", { count: template.tags.length })}>
                {template.tags.map((tag) => (
                  <Chip key={tag.name} color={tag.color}>
                    {tag.name}
                  </Chip>
                ))}
              </Group>
              {template.pipelines.map((p) => (
                <Group key={p.name} title={t("pipeline", { name: p.name })}>
                  {p.stages.map((s, i) => (
                    <Chip key={s.name} color={s.color}>
                      {i + 1}. {s.name}
                    </Chip>
                  ))}
                </Group>
              ))}
              <Group title={t("quickReplies", { count: template.quickReplies.length })}>
                {template.quickReplies.map((q) => (
                  <Chip key={q.title}>{q.title}</Chip>
                ))}
              </Group>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">{t("aiTitle")}</CardTitle>
              <CardDescription className="text-muted-foreground">
                {t("aiDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted p-3 text-xs leading-relaxed text-foreground">
                {aiText}
              </pre>
              <Button type="button" variant="outline" size="sm" onClick={copyAi}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? t("copied") : t("copy")}
              </Button>
            </CardContent>
          </Card>

          {canEditSettings ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={apply} disabled={applying}>
                {applying ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t("applying")}
                  </>
                ) : (
                  t("apply", { name: template.name })
                )}
              </Button>
              <span className="text-xs text-muted-foreground">{t("applyHint")}</span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t("adminOnlyHint")}</p>
          )}

          {report && (
            <Card className="border-primary-soft-2">
              <CardContent className="space-y-2 pt-6 text-sm">
                <p className="font-semibold text-foreground">{t("resultTitle")}</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>{t("resultLine", { label: t("resultFields"), created: report.fields.created, skipped: report.fields.skipped })}</li>
                  <li>{t("resultLine", { label: t("resultTags"), created: report.tags.created, skipped: report.tags.skipped })}</li>
                  <li>{t("resultLine", { label: t("resultPipelines"), created: report.pipelines.created, skipped: report.pipelines.skipped })}</li>
                  <li>{t("resultLine", { label: t("resultQuickReplies"), created: report.quickReplies.created, skipped: report.quickReplies.skipped })}</li>
                  <li>{t(`resultAi.${report.ai}`)}</li>
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {title}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground">
      {color && (
        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: color }} />
      )}
      {children}
    </span>
  );
}
