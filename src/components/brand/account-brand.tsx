"use client";

import { useEffect } from "react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  BRAND_CSS_VARS,
  brandCssVars,
  brandInitial,
  type AccountBranding,
} from "@/lib/branding";
import { GttMark } from "./gtt-logo";

/**
 * Applies the account's brand colour to the whole app by overriding the
 * accent theme variables on <html>. Without a brand colour it does
 * nothing, so each person's own accent choice in Appearance applies.
 * Headless — renders nothing.
 */
export function AccountBrandStyle() {
  const { branding } = useAuth();
  const color = branding.color;

  useEffect(() => {
    if (!color) return;
    const root = document.documentElement;
    const vars = brandCssVars(color);
    for (const name of BRAND_CSS_VARS) root.style.setProperty(name, vars[name]);
    return () => {
      for (const name of BRAND_CSS_VARS) root.style.removeProperty(name);
    };
  }, [color]);

  return null;
}

/**
 * The square mark: the uploaded logo, else a letter in the brand
 * colour when the account has its own name, else the product mark.
 */
export function BrandMark({
  branding,
  className,
}: {
  branding: AccountBranding;
  className?: string;
}) {
  if (branding.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={branding.logoUrl}
        alt={branding.name}
        className={cn("h-8 w-8 shrink-0 rounded-lg object-contain", className)}
      />
    );
  }
  if (branding.isCustom) {
    return (
      <span
        aria-hidden
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-sm font-bold text-primary-foreground",
          className,
        )}
      >
        {brandInitial(branding.name)}
      </span>
    );
  }
  return <GttMark className={className} />;
}

/** Mark + name + tagline, for the sidebar and previews. */
export function BrandLockup({
  branding,
  className,
  showTagline = true,
}: {
  branding: AccountBranding;
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <BrandMark branding={branding} />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-heading text-sm font-bold tracking-tight text-foreground">
          {branding.name}
        </span>
        {showTagline && branding.tagline && (
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {branding.tagline}
          </span>
        )}
      </span>
    </span>
  );
}

/** The signed-in account's lockup. */
export function AccountLogo({ className }: { className?: string }) {
  const { branding } = useAuth();
  return <BrandLockup branding={branding} className={className} />;
}
