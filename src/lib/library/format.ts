import { formatCurrency } from '@/lib/currency'
import {
  LIBRARY_KINDS,
  LIBRARY_LIMITS,
  type LibraryItem,
  type LibraryItemInput,
  type LibraryKind,
} from './types'

// ============================================================
// Pure helpers for library items: validation, the WhatsApp message text
// an agent drops into the composer, and the text mirrored into the AI
// knowledge base.
// ============================================================

type PriceFields = Pick<LibraryItem, 'price' | 'currency' | 'price_note'>

/** "₹45,000 per person", or null when there's no price. */
export function priceLine(item: PriceFields): string | null {
  if (item.price === null || item.price === undefined) return null
  const amount = formatCurrency(Number(item.price), item.currency ?? undefined)
  return item.price_note ? `${amount} ${item.price_note}` : amount
}

/**
 * Message text for WhatsApp. Products and services: bold name, price,
 * description, link. FAQs: just the answer, since the customer asked
 * the question.
 */
export function formatForChat(
  item: Pick<LibraryItem, 'kind' | 'title' | 'body' | 'link_url'> & PriceFields,
): string {
  if (item.kind === 'faq') return item.body.trim()
  const lines = [`*${item.title.trim()}*`]
  const price = priceLine(item)
  if (price) lines.push(price)
  if (item.body.trim()) lines.push('', item.body.trim())
  if (item.link_url) lines.push('', item.link_url.trim())
  return lines.join('\n')
}

const KIND_LABEL: Record<LibraryKind, string> = {
  product: 'Product',
  service: 'Service',
  faq: 'FAQ',
}

/** Text the AI agent retrieves for this item. */
export function toKnowledgeText(
  item: Pick<LibraryItem, 'kind' | 'title' | 'body' | 'link_url' | 'category'> & PriceFields,
): { title: string; content: string } {
  if (item.kind === 'faq') {
    return {
      title: `FAQ: ${item.title.trim()}`,
      content: `Question: ${item.title.trim()}\nAnswer: ${item.body.trim()}`,
    }
  }
  const lines = [`${KIND_LABEL[item.kind]}: ${item.title.trim()}`]
  if (item.category) lines.push(`Category: ${item.category}`)
  const price = priceLine(item)
  if (price) lines.push(`Price: ${price}`)
  if (item.body.trim()) lines.push(`Details: ${item.body.trim()}`)
  if (item.link_url) lines.push(`Link: ${item.link_url.trim()}`)
  return { title: `${KIND_LABEL[item.kind]}: ${item.title.trim()}`, content: lines.join('\n') }
}

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t ? t.slice(0, max) : null
}

function url(v: unknown): string | null {
  const s = str(v, LIBRARY_LIMITS.url)
  if (!s) return null
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

export type ParseResult =
  | { ok: true; value: LibraryItemInput }
  | { ok: false; error: string }

/**
 * Validate a create/update body. `partial` (PATCH) allows missing
 * fields; the result then contains only the fields that were sent.
 */
export function parseLibraryInput(
  body: unknown,
  partial = false,
): ParseResult | { ok: true; value: Partial<LibraryItemInput> } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid request body' }
  const b = body as Record<string, unknown>
  const out: Partial<LibraryItemInput> = {}

  if ('kind' in b || !partial) {
    if (!LIBRARY_KINDS.includes(b.kind as LibraryKind)) {
      return { ok: false, error: 'Kind must be product, service or faq' }
    }
    out.kind = b.kind as LibraryKind
  }
  if ('title' in b || !partial) {
    const title = str(b.title, LIBRARY_LIMITS.title)
    if (!title) return { ok: false, error: 'Name (or question) is required' }
    out.title = title
  }
  if ('body' in b || !partial) {
    out.body = typeof b.body === 'string' ? b.body.trim().slice(0, LIBRARY_LIMITS.body) : ''
  }
  if ('price' in b || !partial) {
    if (b.price === null || b.price === undefined || b.price === '') out.price = null
    else {
      const n = Number(b.price)
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: 'Price must be a positive number' }
      out.price = Math.round(n * 100) / 100
    }
  }
  if ('currency' in b || !partial) {
    const c = str(b.currency, 10)?.toUpperCase() ?? null
    if (c && !/^[A-Z]{3}$/.test(c)) return { ok: false, error: 'Currency must be a 3-letter code' }
    out.currency = c
  }
  if ('price_note' in b || !partial) out.price_note = str(b.price_note, LIBRARY_LIMITS.priceNote)
  if ('link_url' in b || !partial) out.link_url = url(b.link_url)
  if ('image_url' in b || !partial) out.image_url = url(b.image_url)
  if ('category' in b || !partial) out.category = str(b.category, LIBRARY_LIMITS.category)
  if ('is_active' in b || !partial) out.is_active = b.is_active === undefined ? true : b.is_active === true

  // An FAQ needs an answer; it has no price or photo.
  const kind = out.kind
  if (kind === 'faq') {
    if (!partial && !out.body) return { ok: false, error: 'An FAQ needs an answer' }
    out.price = null
    out.price_note = null
    out.image_url = null
  }
  return { ok: true, value: partial ? out : (out as LibraryItemInput) }
}
