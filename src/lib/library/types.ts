// ============================================================
// Library: products, services and FAQs an account keeps ready to send
// in chat and for the AI agent to answer from (migration 063).
// ============================================================

export type LibraryKind = 'product' | 'service' | 'faq'

export const LIBRARY_KINDS: LibraryKind[] = ['product', 'service', 'faq']

export interface LibraryItem {
  id: string
  account_id: string
  kind: LibraryKind
  /** Name, or the question for an FAQ. */
  title: string
  /** Description, or the answer for an FAQ. */
  body: string
  price: number | null
  currency: string | null
  price_note: string | null
  link_url: string | null
  image_url: string | null
  category: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

/** Fields a client may set; everything else is server-owned. */
export type LibraryItemInput = Pick<
  LibraryItem,
  | 'kind'
  | 'title'
  | 'body'
  | 'price'
  | 'currency'
  | 'price_note'
  | 'link_url'
  | 'image_url'
  | 'category'
  | 'is_active'
>

export const LIBRARY_LIMITS = {
  title: 200,
  body: 4000,
  priceNote: 60,
  url: 1000,
  category: 60,
  imageBytes: 5 * 1024 * 1024,
} as const

export const LIBRARY_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
