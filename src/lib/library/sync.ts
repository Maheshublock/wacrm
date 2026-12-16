import type { SupabaseClient } from '@supabase/supabase-js'
import { loadEmbeddingsKey } from '@/lib/ai/config'
import { ingestDocument } from '@/lib/ai/knowledge'
import { toKnowledgeText } from './format'
import type { LibraryItem } from './types'

/**
 * Mirror one library item into the AI knowledge base, so the AI agent
 * answers from the same prices and FAQs the team sends.
 *
 * Active item: upsert its linked ai_knowledge_documents row and rebuild
 * its chunks. Inactive item: remove the document (chunks cascade).
 * Deleting the item removes the document through the foreign key.
 *
 * Best-effort by design: a knowledge failure is logged and reported,
 * but never undoes the library save. Call with a service-role client,
 * always scoped to the item's own account.
 */
export async function syncLibraryKnowledge(
  db: SupabaseClient,
  item: LibraryItem,
  userId: string | null,
): Promise<{ ok: boolean }> {
  try {
    if (!item.is_active) {
      const { error } = await db
        .from('ai_knowledge_documents')
        .delete()
        .eq('account_id', item.account_id)
        .eq('library_item_id', item.id)
      if (error) throw error
      return { ok: true }
    }

    const { title, content } = toKnowledgeText(item)
    const { data: existing, error: findErr } = await db
      .from('ai_knowledge_documents')
      .select('id')
      .eq('account_id', item.account_id)
      .eq('library_item_id', item.id)
      .maybeSingle()
    if (findErr) throw findErr

    let docId = (existing as { id: string } | null)?.id ?? null
    if (docId) {
      const { error } = await db
        .from('ai_knowledge_documents')
        .update({ title, content, updated_at: new Date().toISOString() })
        .eq('id', docId)
      if (error) throw error
    } else {
      const { data, error } = await db
        .from('ai_knowledge_documents')
        .insert({
          account_id: item.account_id,
          created_by: userId,
          title,
          content,
          library_item_id: item.id,
        })
        .select('id')
        .single()
      if (error || !data) throw error ?? new Error('no document id')
      docId = (data as { id: string }).id
    }

    const { key } = await loadEmbeddingsKey(db, item.account_id)
    await ingestDocument(db, item.account_id, { embeddingsApiKey: key }, docId, content)
    return { ok: true }
  } catch (err) {
    console.error('[library] knowledge sync failed:', err)
    return { ok: false }
  }
}
