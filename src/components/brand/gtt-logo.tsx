import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

/**
 * GTT brand mark. Uses the placeholder mark in public/brand/gtt-mark.svg;
 * swap that file for the official GTT logo mark to rebrand everywhere.
 */
export function GttMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/gtt-mark.svg"
      alt={BRAND.company}
      className={cn("h-8 w-8 shrink-0 rounded-lg", className)}
    />
  );
}

/** Mark + "GrabThatTrip" wordmark + small product label. */
export function GttLogo({
  className,
  showTagline = true,
}: {
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <GttMark />
      <span className="flex flex-col leading-tight">
        <span className="font-heading text-sm font-bold tracking-tight text-foreground">
          {BRAND.company}
        </span>
        {showTagline && (
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {BRAND.tagline}
          </span>
        )}
      </span>
    </span>
  );
}
