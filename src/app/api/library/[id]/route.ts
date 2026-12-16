import { NextResponse } from 'next/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'
import { supabaseAdmin } from '@/lib/automations/admin-client'
import { parseLibraryInput } from '@/lib/library/format'
import { syncLibraryKnowledge } from '@/lib/library/sync'
import type { LibraryItem } from '@/lib/library/types'

// PATCH  /api/library/:id  → update fields (agents+); re-mirrored to the AI
// DELETE /api/library/:id  → delete (agents+); its AI document goes with it

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  let ctx
  try {
    ctx = await requireRole('agent')
  } catch (err) {
    return toErrorResponse(err)
  }

  const parsed = parseLibraryInput(await request.json().catch(() => null), true)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const patch = parsed.value
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  // Changing an item to an FAQ clears its price and photo.
  const { data, error } = await ctx.supabase
    .from('library_items')
    .update(patch)
    .eq('id', id)
    .eq('account_id', ctx.accountId)
    .select('*')
    .maybeSingle()
  if (error) {
    console.error('[library] update failed:', error)
    return NextResponse.json({ error: 'Failed to save the item' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const item = data as LibraryItem
  const sync = await syncLibraryKnowledge(supabaseAdmin(), item, ctx.userId)
  return NextResponse.json({ item, aiSynced: sync.ok })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  let ctx
  try {
    ctx = await requireRole('agent')
  } catch (err) {
    return toErrorResponse(err)
  }
  const { data, error } = await ctx.supabase
    .from('library_items')
    .delete()
    .eq('id', id)
    .eq('account_id', ctx.accountId)
    .select('id')
  if (error) {
    console.error('[library] delete failed:', error)
    return NextResponse.json({ error: 'Failed to delete the item' }, { status: 500 })
  }
  if (!data || data.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ deleted: true })
}
