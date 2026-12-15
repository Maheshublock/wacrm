import { afterEach, describe, expect, it, vi } from 'vitest'
import { embeddedSignupPublicConfig, generateTwoStepPin, metaAppSecret } from './embedded-signup'

afterEach(() => vi.unstubAllEnvs())

describe('embedded signup settings', () => {
  it('is off until both numeric IDs are set', () => {
    vi.stubEnv('NEXT_PUBLIC_META_APP_ID', '')
    vi.stubEnv('NEXT_PUBLIC_META_ES_CONFIG_ID', '')
    expect(embeddedSignupPublicConfig()).toBeNull()
    vi.stubEnv('NEXT_PUBLIC_META_APP_ID', '123')
    vi.stubEnv('NEXT_PUBLIC_META_ES_CONFIG_ID', 'abc')
    expect(embeddedSignupPublicConfig()).toBeNull()
    vi.stubEnv('NEXT_PUBLIC_META_ES_CONFIG_ID', ' 456 ')
    expect(embeddedSignupPublicConfig()).toEqual({ appId: '123', configId: '456', sdkVersion: 'v25.0' })
  })

  it('takes the first app secret from a rotation list', () => {
    vi.stubEnv('META_APP_SECRET', ' new , old')
    expect(metaAppSecret()).toBe('new')
    vi.stubEnv('META_APP_SECRET', '')
    expect(metaAppSecret()).toBeNull()
  })

  it('makes 6-digit PINs', () => {
    for (let i = 0; i < 50; i++) expect(generateTwoStepPin()).toMatch(/^\d{6}$/)
  })
})
