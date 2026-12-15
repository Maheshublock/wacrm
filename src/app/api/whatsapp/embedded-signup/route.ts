import { NextResponse } from 'next/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from '@/lib/rate-limit'
import { exchangeEmbeddedSignupCode } from '@/lib/whatsapp/meta-api'
import {
  embeddedSignupPublicConfig,
  generateTwoStepPin,
  metaAppSecret,
} from '@/lib/whatsapp/embedded-signup'
import { saveWhatsAppConnection } from '@/lib/whatsapp/save-connection'
import { isNumericMetaId } from '@/lib/whatsapp/waba-pairing'

/**
 * POST /api/whatsapp/embedded-signup
 * Body: { code, phone_number_id, waba_id } from the Embedded Signup popup.
 *
 * Swaps the one-time code for the customer's business token, then runs
 * the same verify → register → subscribe → encrypted save as the manual
 * form. A new number is registered with a random two-step PIN, which is
 * returned once (`two_step_pin`) so the customer can keep it.
 */
export async function POST(request: Request) {
  let ctx
  try {
    ctx = await requireRole('admin')
  } catch (err) {
    return toErrorResponse(err)
  }

  const limit = checkRateLimit(`whatsapp-admin:${ctx.userId}`, RATE_LIMITS.whatsappAdmin)
  if (!limit.success) return rateLimitResponse(limit)

  const config = embeddedSignupPublicConfig()
  const appSecret = metaAppSecret()
  if (!config || !appSecret) {
    return NextResponse.json(
      { error: 'One-click WhatsApp connect is not switched on for this site yet.' },
      { status: 503 },
    )
  }

  const body = await request.json().catch(() => null)
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  const phoneNumberId = typeof body?.phone_number_id === 'string' ? body.phone_number_id.trim() : ''
  const wabaId = typeof body?.waba_id === 'string' ? body.waba_id.trim() : ''
  if (!code || !isNumericMetaId(phoneNumberId) || !isNumericMetaId(wabaId)) {
    return NextResponse.json(
      { error: 'The WhatsApp signup did not return everything needed. Please try again.' },
      { status: 400 },
    )
  }

  let accessToken: string
  try {
    accessToken = await exchangeEmbeddedSignupCode({ code, appId: config.appId, appSecret })
  } catch (err) {
    console.error('[embedded-signup] code exchange failed:', err instanceof Error ? err.message : err)
    return NextResponse.json(
      {
        error:
          'Meta could not confirm the signup. The link may have expired: please click Connect WhatsApp and try again.',
      },
      { status: 400 },
    )
  }

  // A number this account already has registered keeps its existing
  // two-step PIN: re-registering with a new random PIN would fail and
  // mark a working connection as disconnected.
  const { data: existing } = await ctx.supabase
    .from('whatsapp_config')
    .select('phone_number_id, registered_at')
    .eq('account_id', ctx.accountId)
    .maybeSingle()
  const alreadyRegistered =
    existing?.phone_number_id === phoneNumberId && existing?.registered_at != null
  const pin = alreadyRegistered ? undefined : generateTwoStepPin()
  const res = await saveWhatsAppConnection({
    supabase: ctx.supabase,
    accountId: ctx.accountId,
    userId: ctx.userId,
    phone_number_id: phoneNumberId,
    waba_id: wabaId,
    access_token: accessToken,
    pin,
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  // Only hand the PIN back when it was actually set on the number.
  const pinSet = Boolean(pin) && data.saved === true && data.registered === true
  return NextResponse.json(pinSet ? { ...data, two_step_pin: pin } : data, {
    status: res.status,
  })
}
