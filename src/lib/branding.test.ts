import { describe, expect, it } from 'vitest'
import { BRAND } from './brand'
import {
  brandCssVars,
  brandInitial,
  contrastRatio,
  mixHex,
  normalizeHex,
  readableTextOn,
  resolveBranding,
  safeLogoUrl,
} from './branding'

describe('normalizeHex', () => {
  it('accepts long and short forms, with or without #', () => {
    expect(normalizeHex('#0A6A67')).toBe('#0a6a67')
    expect(normalizeHex('0a6a67')).toBe('#0a6a67')
    expect(normalizeHex(' #abc ')).toBe('#aabbcc')
    expect(normalizeHex('fff')).toBe('#ffffff')
  })

  it('rejects anything else', () => {
    expect(normalizeHex('red')).toBeNull()
    expect(normalizeHex('#12345')).toBeNull()
    expect(normalizeHex('#1234567')).toBeNull()
    expect(normalizeHex('')).toBeNull()
    expect(normalizeHex(null)).toBeNull()
  })
})

describe('safeLogoUrl', () => {
  it('keeps http(s) URLs only', () => {
    expect(safeLogoUrl('https://x.supabase.co/storage/v1/object/public/branding/a/logo.png')).toContain('https://')
    expect(safeLogoUrl('javascript:alert(1)')).toBeNull()
    expect(safeLogoUrl('data:image/png;base64,AAAA')).toBeNull()
    expect(safeLogoUrl('not a url')).toBeNull()
    expect(safeLogoUrl('')).toBeNull()
  })
})

describe('resolveBranding', () => {
  it('falls back to the product defaults', () => {
    const b = resolveBranding(null)
    expect(b).toEqual({
      name: BRAND.company,
      tagline: BRAND.tagline,
      logoUrl: null,
      color: null,
      isCustom: false,
    })
  })

  it('uses the account values, trimmed and validated', () => {
    const b = resolveBranding({
      brand_name: '  Sunrise Clinic ',
      brand_tagline: 'Patient desk',
      brand_logo_url: 'https://cdn.example.com/logo.png',
      brand_color: '#2563EB',
    })
    expect(b.name).toBe('Sunrise Clinic')
    expect(b.tagline).toBe('Patient desk')
    expect(b.logoUrl).toBe('https://cdn.example.com/logo.png')
    expect(b.color).toBe('#2563eb')
    expect(b.isCustom).toBe(true)
  })

  it('ignores a bad colour and blank text', () => {
    const b = resolveBranding({ brand_name: '   ', brand_color: 'blue' })
    expect(b.name).toBe(BRAND.company)
    expect(b.color).toBeNull()
    expect(b.isCustom).toBe(false)
  })
})

describe('colour helpers', () => {
  it('picks readable text on light and dark colours', () => {
    expect(readableTextOn('#0a6a67')).toBe('#ffffff')
    expect(readableTextOn('#0f172a')).toBe('#ffffff')
    expect(readableTextOn('#fde047')).toBe('#111827')
    expect(readableTextOn('#ffffff')).toBe('#111827')
  })

  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5)
  })

  it('mixes colours', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixHex('#0a6a67', '#ffffff', 0)).toBe('#0a6a67')
  })

  it('builds the full set of theme variables', () => {
    const vars = brandCssVars('#2563eb')
    expect(vars['--primary']).toBe('#2563eb')
    expect(vars['--primary-foreground']).toBe('#ffffff')
    expect(vars['--primary-soft']).toBe('rgb(37 99 235 / 0.12)')
    expect(Object.keys(vars)).toHaveLength(10)
  })

  it('gives an initial for the fallback mark', () => {
    expect(brandInitial('sunrise clinic')).toBe('S')
    expect(brandInitial('  ')).toBe('B')
  })
})
