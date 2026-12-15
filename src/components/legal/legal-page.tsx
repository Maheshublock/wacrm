import Link from "next/link";
import type { ReactNode } from "react";

import { LEGAL, isPlaceholder } from "@/lib/legal";

const LINKS = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/data-deletion", label: "Data Deletion" },
];

/** A company detail; unfilled [placeholders] are highlighted. */
export function V({ children }: { children: string }) {
  return isPlaceholder(children) ? (
    <mark className="rounded bg-amber-100 px-1 text-amber-900">{children}</mark>
  ) : (
    <>{children}</>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

/** Shared frame for the public legal pages. */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link href="/login" className="font-heading text-sm font-bold text-foreground">
            {LEGAL.productName}
          </Link>
          <nav className="flex flex-wrap gap-4 text-sm">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-primary">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-8 px-6 py-10">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">Last updated: {LEGAL.lastUpdated}</p>
          <div className="pt-2 text-[15px] leading-relaxed text-muted-foreground">{intro}</div>
        </div>
        {children}
        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          {LEGAL.productName} is provided by <V>{LEGAL.companyName}</V>, <V>{LEGAL.address}</V>.
          Questions: <V>{LEGAL.email}</V>
        </footer>
      </main>
    </div>
  );
}
