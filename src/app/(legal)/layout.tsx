import type { ReactNode } from "react";

// Public legal pages (terms, privacy, refunds, data deletion). No login
// needed: Meta's app review and customers must be able to open them.
export default function LegalLayout({ children }: { children: ReactNode }) {
  return children;
}
