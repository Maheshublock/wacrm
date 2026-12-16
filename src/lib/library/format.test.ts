import { describe, expect, it } from 'vitest'
import { formatForChat, parseLibraryInput, priceLine, toKnowledgeText } from './format'

const tour = {
  kind: 'product' as const,
  title: ' Kerala Backwaters 5N/6D ',
  body: 'Houseboat stay, Munnar tea gardens and Alleppey.',
  price: 45000,
  currency: 'INR',
  price_note: 'per person',
  link_url: 'https://example.com/kerala',
  category: 'Domestic tours',
}

describe('priceLine', () => {
  it('formats a price with its note', () => {
    expect(priceLine(tour)).toMatch(/45,000 per person$/)
    expect(priceLine(tour)).toContain('₹')
  })
  it('is null without a price', () => {
    expect(priceLine({ price: null, currency: 'INR', price_note: 'per night' })).toBeNull()
  })
})

describe('formatForChat', () => {
  it('builds a product message: bold name, price, details, link', () => {
    const text = formatForChat(tour)
    const lines = text.split('\n')
    expect(lines[0]).toBe('*Kerala Backwaters 5N/6D*')
    expect(lines[1]).toMatch(/45,000 per person/)
    expect(text).toContain('Houseboat stay')
    expect(lines.at(-1)).toBe('https://example.com/kerala')
  })

  it('leaves out what is missing', () => {
    expect(
      formatForChat({ kind: 'service', title: 'Visa assistance', body: '', price: null, currency: null, price_note: null, link_url: null }),
    ).toBe('*Visa assistance*')
  })

  it('sends only the answer for an FAQ', () => {
    expect(
      formatForChat({ kind: 'faq', title: 'Do you do refunds?', body: ' Yes, within 7 days. ', price: null, currency: null, price_note: null, link_url: null }),
    ).toBe('Yes, within 7 days.')
  })
})

describe('toKnowledgeText', () => {
  it('labels products for the AI with price and link', () => {
    const k = toKnowledgeText(tour)
    expect(k.title).toBe('Product: Kerala Backwaters 5N/6D')
    expect(k.content).toContain('Category: Domestic tours')
    expect(k.content).toMatch(/Price: .*45,000 per person/)
    expect(k.content).toContain('Link: https://example.com/kerala')
  })

  it('writes FAQs as question and answer', () => {
    const k = toKnowledgeText({ kind: 'faq', title: 'Office hours?', body: '10 AM to 7 PM, Monday to Saturday', price: null, currency: null, price_note: null, link_url: null, category: null })
    expect(k.content).toBe('Question: Office hours?\nAnswer: 10 AM to 7 PM, Monday to Saturday')
  })
})

describe('parseLibraryInput', () => {
  it('accepts a full product and normalises it', () => {
    const r = parseLibraryInput({ ...tour, currency: 'inr', price: '45000.456', is_active: true })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value).toMatchObject({ title: 'Kerala Backwaters 5N/6D', currency: 'INR', price: 45000.46 })
  })

  it('rejects bad input', () => {
    expect(parseLibraryInput({ kind: 'gadget', title: 'x' }).ok).toBe(false)
    expect(parseLibraryInput({ kind: 'product', title: '  ' }).ok).toBe(false)
    expect(parseLibraryInput({ kind: 'product', title: 'x', price: -5 }).ok).toBe(false)
    expect(parseLibraryInput({ kind: 'product', title: 'x', currency: 'RUPEE' }).ok).toBe(false)
    expect(parseLibraryInput({ kind: 'faq', title: 'Question?', body: '' }).ok).toBe(false)
    expect(parseLibraryInput(null).ok).toBe(false)
  })

  it('drops unsafe links and clears price and photo on FAQs', () => {
    const r = parseLibraryInput({
      kind: 'faq',
      title: 'Q?',
      body: 'A.',
      price: 100,
      image_url: 'https://x.com/a.png',
      link_url: 'javascript:alert(1)',
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value).toMatchObject({ price: null, image_url: null, link_url: null, is_active: true })
  })

  it('returns only the sent fields for a partial update', () => {
    const r = parseLibraryInput({ is_active: false }, true)
    expect(r).toEqual({ ok: true, value: { is_active: false } })
  })
})
