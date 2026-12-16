import { NextResponse } from 'next/server'
import { getCurrentAccount, requireRole, toErrorResponse } from '@/lib/auth/account'
import { supabaseAdmin } from '@/lib/automations/admin-client'
import { parseLibraryInput } from '@/lib/library/format'
import { syncLibraryKnowledge } from '@/lib/library/sync'
import type { LibraryItem, LibraryItemInput } from '@/lib/library/types'

// GET  /api/library            → every item in the caller's account
// POST /api/library { item }   → create (agents+); mirrored to the AI

export async function GET() {
  try {
    const { supabase, accountId } = await getCurrentAccount()
    const { data, error } = await supabase
      .from('library_items')
      .select('*')
      .eq('account_id', accountId)
      .order('kind')
      .order('title')
    if (error) throw error
    return NextResponse.json({ items: data ?? [] })
  } catch (err) {
    return toErrorResponse(err)
  }
}

export async function POST(request: Request) {
  let ctx
  try {
    ctx = await requireRole('agent')
  } catch (err) {
    return toErrorResponse(err)
  }
  const parsed = parseLibraryInput(await request.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const { data, error } = await ctx.supabase
    .from('library_items')
    .insert({
      ...(parsed.value as LibraryItemInput),
      account_id: ctx.accountId,
      created_by: ctx.userId,
    })
    .select('*')
    .single()
  if (error || !data) {
    console.error('[library] create failed:', error)
    return NextResponse.json({ error: 'Failed to save the item' }, { status: 500 })
  }

  const item = data as LibraryItem
  const sync = await syncLibraryKnowledge(supabaseAdmin(), item, ctx.userId)
  return NextResponse.json({ item, aiSynced: sync.ok }, { status: 201 })
}
