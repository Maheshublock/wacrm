import { NextResponse } from 'next/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'
import { supabaseAdmin } from '@/lib/automations/admin-client'
import { getTemplate } from '@/lib/templates'
import { applyTemplate } from '@/lib/templates/apply'

// POST /api/templates/apply  { template: 'travel' }
// Admins+ apply an industry template to their own account. Writes use
// the service-role client after the role check and are always scoped
// to the caller's account id (never one from the request).

export async function POST(request: Request) {
  let ctx
  try {
    ctx = await requireRole('admin')
  } catch (err) {
    return toErrorResponse(err)
  }

  const body = await request.json().catch(() => null)
  const template = getTemplate(typeof body?.template === 'string' ? body.template : '')
  if (!template) {
    return NextResponse.json({ error: 'Unknown or unavailable template' }, { status: 400 })
  }

  const db = supabaseAdmin()

  // `{company}` = the account's brand name, else its account name.
  const { data: acct } = await db
    .from('accounts')
    .select('name, brand_name')
    .eq('id', ctx.accountId)
    .maybeSingle()
  const company =
    (acct as { brand_name?: string | null } | null)?.brand_name?.trim() ||
    ctx.account.name

  try {
    const report = await applyTemplate(db, template, {
      accountId: ctx.accountId,
      userId: ctx.userId,
      company,
    })
    return NextResponse.json({ report, company })
  } catch (err) {
    console.error('[templates/apply] failed:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to apply template' },
      { status: 500 },
    )
  }
}
