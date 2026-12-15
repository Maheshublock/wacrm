import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  existing: null as Record<string, unknown> | null,
  exchange: vi.fn(),
  save: vi.fn(),
  role: 'admin' as 'admin' | 'agent',
}))

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}))

vi.mock('@/lib/auth/account', () => ({
  requireRole: async () => {
    if (h.role !== 'admin') throw new Error('forbidden')
    return {
      accountId: 'acc-1',
      userId: 'user-1',
      role: 'admin',
      supabase: {
        from: () => ({
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: h.existing, error: null }) }),
          }),
        }),
      },
    }
  },
  toErrorResponse: (err: unknown) => ({
    body: { error: err instanceof Error ? err.message : 'error' },
    status: 403,
  }),
}))

vi.mock('@/lib/rate-limit', () => ({
  checkRateLimit: () => ({ success: true }),
  rateLimitResponse: () => ({ status: 429 }),
  RATE_LIMITS: { whatsappAdmin: {} },
}))

vi.mock('@/lib/whatsapp/meta-api', () => ({
  exchangeEmbeddedSignupCode: h.exchange,
}))

vi.mock('@/lib/whatsapp/save-connection', () => ({
  saveWhatsAppConnection: h.save,
}))

import { POST } from './route'

const req = (body: unknown) =>
  new Request('http://x/api/whatsapp/embedded-signup', {
    method: 'POST',
    body: JSON.stringify(body),
  })

const GOOD = { code: 'abc', phone_number_id: '111', waba_id: '222' }

type Res = { status: number; body: Record<string, unknown> }

beforeEach(() => {
  h.existing = null
  h.role = 'admin'
  h.exchange.mockReset().mockResolvedValue('business-token')
  h.save.mockReset().mockImplementation(async () => ({
    status: 200,
    json: async () => ({ success: true, saved: true, registered: true }),
  }))
  vi.stubEnv('NEXT_PUBLIC_META_APP_ID', '1234')
  vi.stubEnv('NEXT_PUBLIC_META_ES_CONFIG_ID', '5678')
  vi.stubEnv('META_APP_SECRET', ' secret-a , secret-b')
})

afterEach(() => vi.unstubAllEnvs())

describe('POST /api/whatsapp/embedded-signup', () => {
  it('exchanges the code, saves with a new PIN and returns the PIN once', async () => {
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(res.status).toBe(200)
    expect(h.exchange).toHaveBeenCalledWith({ code: 'abc', appId: '1234', appSecret: 'secret-a' })
    const saved = h.save.mock.calls[0][0]
    expect(saved).toMatchObject({
      accountId: 'acc-1',
      phone_number_id: '111',
      waba_id: '222',
      access_token: 'business-token',
    })
    expect(saved.pin).toMatch(/^\d{6}$/)
    expect(res.body.two_step_pin).toBe(saved.pin)
  })

  it('keeps the existing PIN for a number already registered here', async () => {
    h.existing = { phone_number_id: '111', registered_at: '2026-12-01T00:00:00Z' }
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(h.save.mock.calls[0][0].pin).toBeUndefined()
    expect(res.body.two_step_pin).toBeUndefined()
  })

  it('does not return a PIN when registration failed', async () => {
    h.save.mockResolvedValueOnce({
      status: 200,
      json: async () => ({ success: false, saved: true, registered: false, error: 'PIN mismatch' }),
    })
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(res.body.two_step_pin).toBeUndefined()
    expect(res.body.error).toBe('PIN mismatch')
  })

  it('is off (503) until the app and config IDs are set', async () => {
    vi.stubEnv('NEXT_PUBLIC_META_ES_CONFIG_ID', '')
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(res.status).toBe(503)
    expect(h.exchange).not.toHaveBeenCalled()
  })

  it('rejects missing or non-numeric ids', async () => {
    for (const body of [
      { ...GOOD, code: '' },
      { ...GOOD, phone_number_id: '+91 99' },
      { ...GOOD, waba_id: undefined },
    ]) {
      const res = (await POST(req(body))) as unknown as Res
      expect(res.status).toBe(400)
    }
    expect(h.exchange).not.toHaveBeenCalled()
  })

  it('explains an expired or bad code without saving', async () => {
    h.exchange.mockRejectedValueOnce(new Error('code expired'))
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(res.status).toBe(400)
    expect(String(res.body.error)).toContain('try again')
    expect(h.save).not.toHaveBeenCalled()
  })

  it('needs an admin', async () => {
    h.role = 'agent'
    const res = (await POST(req(GOOD))) as unknown as Res
    expect(res.status).toBe(403)
    expect(h.exchange).not.toHaveBeenCalled()
  })
})
