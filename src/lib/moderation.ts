import { createAdminClient } from '@/lib/supabase/admin'

export async function findBlockedWord(text: string): Promise<string | null> {
  const normalized = text.trim().toLowerCase()
  if (!normalized) return null

  try {
    const admin = createAdminClient()
    const { data } = await admin.from('blocked_words').select('word')
    const words = (data ?? []).map((row) => String(row.word).toLowerCase())

    for (const word of words) {
      if (!word) continue
      // Match whole word or phrase boundaries when alphanumeric
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(`(^|\\W)${escaped}($|\\W)`, 'i')
      if (regex.test(normalized)) {
        return word
      }
    }
  } catch (err) {
    console.error('Blocked word check failed:', err)
  }

  return null
}
