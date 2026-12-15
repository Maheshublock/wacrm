import { BRAND } from './brand'

// ============================================================
// White-label branding per account.
//
// Each account can set its own name, tagline, logo and brand colour
// (accounts.brand_*, migration 062). NULL columns fall back to the
// product defaults in `BRAND`, so a fresh account looks like the
// product until an admin rebrands it in Settings → Branding.
// ============================================================

export interface AccountBrandingColumns {
  brand_name?: string | null
  brand_tagline?: string | null
  brand_logo_url?: string | null
  brand_color?: string | null
}

export interface AccountBranding {
  /** Name shown in the sidebar and as the wordmark. */
  name: string
  /** Small line under the name. */
  tagline: string
  /** Public URL of the uploaded logo, or null to use the default mark. */
  logoUrl: string | null
  /** Brand colour as `#rrggbb`, or null to keep the user's theme. */
  color: string | null
  /** True when the account has set any branding of its own. */
  isCustom: boolean
}

export const BRAND_NAME_MAX = 60
export const BRAND_TAGLINE_MAX = 60
export const BRAND_LOGO_MAX_BYTES = 1024 * 1024
export const BRAND_LOGO_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
] as const

/** A few starting colours for the picker. */
export const BRAND_COLOR_PRESETS = [
  '#0a6a67',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#e43a36',
  '#ea580c',
  '#16a34a',
  '#0f172a',
] as const

const HEX6 = /^#[0-9a-f]{6}$/

/**
 * Normalise user input to `#rrggbb` (lowercase). Accepts `#abc`,
 * `abc`, `#aabbcc` and `aabbcc`, with surrounding spaces. Anything else
 * returns null.
 */
export function normalizeHex(input: string | null | undefined): string | null {
  if (typeof input !== 'string') return null
  let v = input.trim().toLowerCase()
  if (!v) return null
  if (!v.startsWith('#')) v = `#${v}`
  if (/^#[0-9a-f]{3}$/.test(v)) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  }
  return HEX6.test(v) ? v : null
}

function clean(text: string | null | undefined, max: number): string | null {
  if (typeof text !== 'string') return null
  const v = text.trim().slice(0, max)
  return v || null
}

/** Only http(s) URLs are used as a logo source. */
export function safeLogoUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    const u = new URL(url.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

/** Resolve an account row's brand columns against the product defaults. */
export function resolveBranding(
  account: AccountBrandingColumns | null | undefined,
): AccountBranding {
  const name = clean(account?.brand_name, BRAND_NAME_MAX)
  const tagline = clean(account?.brand_tagline, BRAND_TAGLINE_MAX)
  const logoUrl = safeLogoUrl(account?.brand_logo_url)
  const color = normalizeHex(account?.brand_color)
  return {
    name: name ?? BRAND.company,
    tagline: tagline ?? BRAND.tagline,
    logoUrl,
    color,
    isCustom: Boolean(name || tagline || logoUrl || color),
  }
}

function toRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b]
    .map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0'))
    .join('')}`
}

/** WCAG relative luminance of `#rrggbb`. */
export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two colours. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

const LIGHT_TEXT = '#ffffff'
const DARK_TEXT = '#111827'

/** The more readable of white or near-black text on `hex`. */
export function readableTextOn(hex: string): string {
  return contrastRatio(hex, LIGHT_TEXT) >= contrastRatio(hex, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT
}

/** Blend `hex` toward `other` by `amount` (0–1). */
export function mixHex(hex: string, other: string, amount: number): string {
  const a = toRgb(hex)
  const b = toRgb(other)
  return toHex([
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ])
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex)
  return `rgb(${r} ${g} ${b} / ${alpha})`
}

/** Names of the CSS variables a brand colour overrides. */
export const BRAND_CSS_VARS = [
  '--primary',
  '--primary-foreground',
  '--primary-hover',
  '--primary-soft',
  '--primary-soft-2',
  '--ring',
  '--chart-1',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--sidebar-ring',
] as const

/**
 * The theme variables for a brand colour, in the same set the built-in
 * accent themes in globals.css define.
 */
export function brandCssVars(
  hex: string,
): Record<(typeof BRAND_CSS_VARS)[number], string> {
  const fg = readableTextOn(hex)
  const hover = fg === LIGHT_TEXT ? mixHex(hex, '#ffffff', 0.12) : mixHex(hex, '#000000', 0.1)
  return {
    '--primary': hex,
    '--primary-foreground': fg,
    '--primary-hover': hover,
    '--primary-soft': withAlpha(hex, 0.12),
    '--primary-soft-2': withAlpha(hex, 0.22),
    '--ring': hex,
    '--chart-1': hex,
    '--sidebar-primary': hex,
    '--sidebar-primary-foreground': fg,
    '--sidebar-ring': hex,
  }
}

/** First letter for the fallback logo mark. */
export function brandInitial(name: string): string {
  const ch = name.trim().charAt(0)
  return ch ? ch.toUpperCase() : 'B'
}
