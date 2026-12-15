import type { SupabaseClient } from '@supabase/supabase-js'
import { fillCompany } from './index'
import type { IndustryTemplate } from './types'

// ============================================================
// Apply an industry template to one account.
//
// Additive and safe to repeat: each item is matched by name (case and
// surrounding spaces ignored) against what the account already has,
// and only missing ones are created. Nothing is edited or deleted.
// A pipeline that already exists keeps its own stages.
//
// The AI instructions are filled in only when the account has an AI
// setup whose instructions are still empty — the AI needs a key first,
// and someone's own instructions are never overwritten.
// ============================================================

export interface ApplyCounts {
  created: number
  skipped: number
}

export interface ApplyReport {
  fields: ApplyCounts
  tags: ApplyCounts
  pipelines: ApplyCounts
  quickReplies: ApplyCounts
  /** 'set' = instructions written; 'kept' = the account already had its
   *  own; 'no_ai' = no AI setup yet (instructions shown to copy instead). */
  ai: 'set' | 'kept' | 'no_ai'
}

export interface ApplyContext {
  accountId: string
  userId: string
  /** Brand name used for `{company}`. */
  company: string
}

const key = (s: string) => s.trim().toLowerCase()

async function existingNames(
  db: SupabaseClient,
  table: string,
  column: string,
  accountId: string,
): Promise<Set<string>> {
  const { data, error } = await db.from(table).select(column).eq('account_id', accountId)
  if (error) throw new Error(`${table}: ${error.message}`)
  const rows = (data ?? []) as unknown as Record<string, unknown>[]
  return new Set(rows.map((r) => key(String(r[column] ?? ''))))
}

function split<T>(items: T[], name: (t: T) => string, have: Set<string>) {
  const seen = new Set(have)
  const todo: T[] = []
  for (const item of items) {
    const k = key(name(item))
    if (!k || seen.has(k)) continue
    seen.add(k)
    todo.push(item)
  }
  return { todo, skipped: items.length - todo.length }
}

async function insertAll(db: SupabaseClient, table: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return
  const { error } = await db.from(table).insert(rows)
  if (error) throw new Error(`${table}: ${error.message}`)
}

export async function applyTemplate(
  db: SupabaseClient,
  template: IndustryTemplate,
  ctx: ApplyContext,
): Promise<ApplyReport> {
  const { accountId, userId } = ctx
  const fill = (t: string) => fillCompany(t, ctx.company)

  // Contact fields
  const fieldNames = await existingNames(db, 'custom_fields', 'field_name', accountId)
  const fields = split(template.fields, (f) => f, fieldNames)
  await insertAll(
    db,
    'custom_fields',
    fields.todo.map((f) => ({
      account_id: accountId,
      user_id: userId,
      field_name: f,
      field_type: 'text',
    })),
  )

  // Tags
  const tagNames = await existingNames(db, 'tags', 'name', accountId)
  const tags = split(template.tags, (t) => t.name, tagNames)
  await insertAll(
    db,
    'tags',
    tags.todo.map((t) => ({ account_id: accountId, user_id: userId, name: t.name, color: t.color })),
  )

  // Pipelines, each with its stages
  const pipelineNames = await existingNames(db, 'pipelines', 'name', accountId)
  const pipelines = split(template.pipelines, (p) => p.name, pipelineNames)
  for (const p of pipelines.todo) {
    const { data, error } = await db
      .from('pipelines')
      .insert({ account_id: accountId, user_id: userId, name: p.name })
      .select('id')
      .single()
    if (error || !data) throw new Error(`pipelines: ${error?.message ?? 'no id returned'}`)
    await insertAll(
      db,
      'pipeline_stages',
      p.stages.map((s, i) => ({
        pipeline_id: (data as { id: string }).id,
        name: s.name,
        color: s.color,
        position: i,
      })),
    )
  }

  // Quick replies (plain text)
  const replyTitles = await existingNames(db, 'quick_replies', 'title', accountId)
  const replies = split(template.quickReplies, (q) => q.title, replyTitles)
  await insertAll(
    db,
    'quick_replies',
    replies.todo.map((q) => ({
      account_id: accountId,
      user_id: userId,
      title: q.title,
      kind: 'text',
      content_text: fill(q.text),
    })),
  )

  // AI instructions — only into an existing, still-empty setup.
  let ai: ApplyReport['ai'] = 'no_ai'
  const { data: cfg, error: cfgErr } = await db
    .from('ai_configs')
    .select('id, system_prompt, handoff_message')
    .eq('account_id', accountId)
    .maybeSingle()
  if (cfgErr) throw new Error(`ai_configs: ${cfgErr.message}`)
  if (cfg) {
    const row = cfg as {
      id: string
      system_prompt: string | null
      handoff_message?: string | null
    }
    const patch: Record<string, string> = {}
    if (row.system_prompt && row.system_prompt.trim()) {
      ai = 'kept'
    } else {
      patch.system_prompt = fill(template.aiInstructions)
      ai = 'set'
    }
    // The handoff message follows the same rule on its own.
    if (!row.handoff_message || !row.handoff_message.trim()) {
      patch.handoff_message = fill(template.aiHandoffMessage)
    }
    if (Object.keys(patch).length > 0) {
      const { error } = await db.from('ai_configs').update(patch).eq('id', row.id)
      if (error) throw new Error(`ai_configs: ${error.message}`)
    }
  }

  return {
    fields: { created: fields.todo.length, skipped: fields.skipped },
    tags: { created: tags.todo.length, skipped: tags.skipped },
    pipelines: { created: pipelines.todo.length, skipped: pipelines.skipped },
    quickReplies: { created: replies.todo.length, skipped: replies.skipped },
    ai,
  }
}
