import { BRAND } from './brand'

/**
 * Company details used by the public legal pages (/terms, /privacy,
 * /refund-policy, /data-deletion).
 *
 * The product will be sold by a new company that is not formed yet, so
 * these are placeholders. Fill them in once the company exists, and have
 * a lawyer review the pages before taking paying customers. Anything
 * still in [square brackets] shows on the page highlighted, so a missing
 * value is easy to spot.
 */
export const LEGAL = {
  /** The product's public name. */
  productName: BRAND.productName,
  /** Registered legal name of the selling company. */
  companyName: '[Company legal name]',
  /** Registered office address. */
  address: '[Registered office address, India]',
  /** Contact email for legal, privacy and billing questions. */
  email: '[legal@yourdomain.com]',
  /** Grievance Officer under India's DPDP Act 2023 and IT Rules 2011. */
  grievanceOfficer: '[Grievance Officer name]',
  grievanceEmail: '[grievance@yourdomain.com]',
  /** Courts for disputes. */
  jurisdiction: '[City], India',
  /** Date these pages last changed, shown at the top of each. */
  lastUpdated: '15 December 2026',
  /** Free trial length in days. */
  trialDays: 14,
} as const

/** True when a value is still an unfilled [placeholder]. */
export function isPlaceholder(value: string): boolean {
  return /^\[.*\]$/.test(value.trim())
}
