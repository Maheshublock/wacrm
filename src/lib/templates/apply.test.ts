import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { applyTemplate } from './apply'
import { TRAVEL_TEMPLATE } from './travel'
import { CLINIC_TEMPLATE } from './clinic'
import { TEMPLATE_LISTINGS, fillCompany, getTemplate, isTemplateId } from './index'

type Row = Record<string, unknown>

/** Tiny in-memory stand-in for the few Supabase calls apply.ts makes. */
function fakeDb(seed: Record<string, Row[]> = {}) {
  const tables: Record<string, Row[]> = {}
  for (const [k, v] of Object.entries(seed)) tables[k] = v.map((r) => ({ ...r }))
  let nextId = 1
  const rows = (t: string) => (tables[t] ??= [])

  const db = {
    from(table: string) {
      const filters: [string, unknown][] = []
      const match = () => rows(table).filter((r) => filters.every(([c, v]) => r[c] === v))
      const q = {
        select() {
          return q
        },
        eq(col: string, val: unknown) {
          filters.push([col, val])
          return q
        },
        maybeSingle() {
          return Promise.resolve({ data: match()[0] ?? null, error: null })
        },
        then(resolve: (v: unknown) => void) {
          resolve({ data: match(), error: null })
        },
        insert(input: Row | Row[]) {
          const list = (Array.isArray(input) ? input : [input]).map((r) => ({
            id: `id-${nextId++}`,
            ...r,
          }))
          rows(table).push(...list)
          const res = { data: list, error: null }
          return {
            then: (resolve: (v: unknown) => void) => resolve(res),
            select: () => ({ single: () => Promise.resolve({ data: list[0], error: null }) }),
          }
        },
        update(patch: Row) {
          return {
            eq(col: string, val: unknown) {
              for (const r of rows(table)) if (r[col] === val) Object.assign(r, patch)
              return Promise.resolve({ error: null })
            },
          }
        },
      }
      return q
    },
  }
  return { db: db as unknown as SupabaseClient, tables }
}

const CTX = { accountId: 'acc-1', userId: 'user-1', company: 'Sunrise Travels' }

describe('applyTemplate (travel)', () => {
  it('creates every item on an empty account', async () => {
    const { db, tables } = fakeDb()
    const report = await applyTemplate(db, TRAVEL_TEMPLATE, CTX)

    expect(report.fields).toEqual({ created: TRAVEL_TEMPLATE.fields.length, skipped: 0 })
    expect(report.tags.created).toBe(TRAVEL_TEMPLATE.tags.length)
    expect(report.pipelines.created).toBe(2)
    expect(report.quickReplies.created).toBe(TRAVEL_TEMPLATE.quickReplies.length)
    expect(report.ai).toBe('no_ai')

    expect(tables.pipeline_stages).toHaveLength(
      TRAVEL_TEMPLATE.pipelines.reduce((n, p) => n + p.stages.length, 0),
    )
    expect(tables.tags.every((t) => t.account_id === 'acc-1')).toBe(true)
    const welcome = tables.quick_replies.find((q) => q.title === 'Welcome')
    expect(welcome?.content_text).toContain('Sunrise Travels')
    expect(String(welcome?.content_text)).not.toContain('{company}')
  })

  it('is safe to run twice: the second run creates nothing', async () => {
    const { db, tables } = fakeDb()
    await applyTemplate(db, TRAVEL_TEMPLATE, CTX)
    const counts = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]))
    const second = await applyTemplate(db, TRAVEL_TEMPLATE, CTX)

    expect(second.fields.created + second.tags.created + second.pipelines.created + second.quickReplies.created).toBe(0)
    expect(Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]))).toEqual(counts)
  })

  it('skips names the account already has, ignoring case and spaces', async () => {
    const { db, tables } = fakeDb({
      tags: [{ account_id: 'acc-1', name: '  visa ' }],
      pipelines: [{ id: 'p-old', account_id: 'acc-1', name: 'TRAVEL SALES' }],
      // Another account's data must not count.
      custom_fields: [{ account_id: 'acc-2', field_name: 'Destination' }],
    })
    const report = await applyTemplate(db, TRAVEL_TEMPLATE, CTX)

    expect(report.tags.skipped).toBe(1)
    expect(report.pipelines).toEqual({ created: 1, skipped: 1 })
    expect(report.fields.skipped).toBe(0)
    // The existing pipeline keeps its own stages.
    expect(tables.pipeline_stages.some((s) => s.pipeline_id === 'p-old')).toBe(false)
  })

  it('fills empty AI instructions but never overwrites existing ones', async () => {
    const empty = fakeDb({ ai_configs: [{ id: 'ai-1', account_id: 'acc-1', system_prompt: '  ' }] })
    expect((await applyTemplate(empty.db, TRAVEL_TEMPLATE, CTX)).ai).toBe('set')
    expect(String(empty.tables.ai_configs[0].system_prompt)).toContain('Sunrise Travels')
    expect(String(empty.tables.ai_configs[0].handoff_message)).toContain('Sunrise Travels travel expert')

    const own = fakeDb({
      ai_configs: [
        { id: 'ai-1', account_id: 'acc-1', system_prompt: 'Our own rules', handoff_message: 'We will call you.' },
      ],
    })
    expect((await applyTemplate(own.db, TRAVEL_TEMPLATE, CTX)).ai).toBe('kept')
    expect(own.tables.ai_configs[0].system_prompt).toBe('Our own rules')
    expect(own.tables.ai_configs[0].handoff_message).toBe('We will call you.')
  })
})

describe('template registry', () => {
  it('lists all five industries, all ready', () => {
    expect(TEMPLATE_LISTINGS).toHaveLength(5)
    expect(TEMPLATE_LISTINGS.every((l) => l.status === 'ready')).toBe(true)
    expect(getTemplate('travel')).toBe(TRAVEL_TEMPLATE)
    expect(getTemplate('clinic')).toBe(CLINIC_TEMPLATE)
    expect(getTemplate('bakery')).toBeNull()
    expect(isTemplateId('real_estate')).toBe(true)
    expect(isTemplateId('bakery')).toBe(false)
  })

  it('keeps templates free of one company\'s details', () => {
    for (const l of TEMPLATE_LISTINGS) {
      if (l.status !== 'ready') continue
      const tpl = l.template
      const text = JSON.stringify(tpl).toLowerCase()
      for (const word of ['grabthattrip', 'gtt', '+91', '@', '₹']) {
        expect(text).not.toContain(word)
      }
    }
  })

  it('gives every ready template unique names and valid colours', () => {
    for (const l of TEMPLATE_LISTINGS) {
      if (l.status !== 'ready') continue
      const tpl = l.template
      const lists = [
        tpl.fields,
        tpl.tags.map((t) => t.name),
        tpl.pipelines.map((p) => p.name),
        tpl.quickReplies.map((q) => q.title),
      ]
      for (const names of lists) {
        expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length)
      }
      const colours = [...tpl.tags, ...tpl.pipelines.flatMap((p) => p.stages)].map((x) => x.color)
      for (const c of colours) expect(c).toMatch(/^#[0-9a-f]{6}$/)
      expect(tpl.aiInstructions).toContain('{company}')
    }
  })

  it('applies every ready template on an empty account, then again with no changes', async () => {
    for (const l of TEMPLATE_LISTINGS) {
      if (l.status !== 'ready') continue
      const { db } = fakeDb()
      const first = await applyTemplate(db, l.template, CTX)
      expect(first.fields.created).toBe(l.template.fields.length)
      expect(first.pipelines.created).toBe(l.template.pipelines.length)
      const second = await applyTemplate(db, l.template, CTX)
      expect(second.tags.created + second.quickReplies.created).toBe(0)
    }
  })

  it('applies the clinic template on an empty account', async () => {
    const { db, tables } = fakeDb()
    const report = await applyTemplate(db, CLINIC_TEMPLATE, CTX)
    expect(report.pipelines.created).toBe(2)
    expect(tables.quick_replies.find((q) => q.title === 'Reminder')?.content_text).toContain('Sunrise Travels')
  })

  it('fills {company}, with a fallback for a blank name', () => {
    expect(fillCompany('Hi from {company} and {company}', 'Acme')).toBe('Hi from Acme and Acme')
    expect(fillCompany('Hi from {company}', '  ')).toBe('Hi from our company')
  })
})
