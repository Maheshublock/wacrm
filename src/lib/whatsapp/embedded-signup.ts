import { randomInt } from 'node:crypto'

// ============================================================
// Meta Embedded Signup ("Connect WhatsApp" in one click).
//
// Turned on by setting, in Vercel:
//   NEXT_PUBLIC_META_APP_ID          the Meta app's ID
//   NEXT_PUBLIC_META_ES_CONFIG_ID    the Embedded Signup configuration ID
//                                    (Meta app → Facebook Login for Business
//                                    → Configurations)
//   META_APP_SECRET                  already set for webhook signatures
// Until both public IDs are set, the button stays hidden and only the
// manual form shows. Embedded Signup works for other businesses only
// after the app owner is a verified Meta Tech Provider.
// ============================================================

export interface EmbeddedSignupPublicConfig {
  appId: string
  configId: string
  /** Graph version for the Facebook JS SDK (FB.init). */
  sdkVersion: string
}

/** Client-safe settings, or null when Embedded Signup is off. */
export function embeddedSignupPublicConfig(): EmbeddedSignupPublicConfig | null {
  const appId = (process.env.NEXT_PUBLIC_META_APP_ID ?? '').trim()
  const configId = (process.env.NEXT_PUBLIC_META_ES_CONFIG_ID ?? '').trim()
  if (!/^\d+$/.test(appId) || !/^\d+$/.test(configId)) return null
  const sdkVersion = (process.env.NEXT_PUBLIC_META_SDK_VERSION ?? '').trim() || 'v25.0'
  return { appId, configId, sdkVersion }
}

/**
 * The app secret for the code exchange. META_APP_SECRET may hold a
 * comma-separated list during rotation (for webhook signatures); the
 * first entry is the current secret.
 */
export function metaAppSecret(): string | null {
  const first = (process.env.META_APP_SECRET ?? '')
    .split(',')
    .map((s) => s.trim())
    .find(Boolean)
  return first ?? null
}

/** A random 6-digit two-step verification PIN for registering a new number. */
export function generateTwoStepPin(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}
