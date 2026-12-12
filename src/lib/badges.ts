import { createAdminClient } from '@/lib/supabase/admin'

export async function awardBadge(
  userId: string,
  badgeSlug: string
): Promise<void> {
  try {
    const admin = createAdminClient()
    const { data: badge } = await admin
      .from('badges')
      .select('id')
      .eq('slug', badgeSlug)
      .maybeSingle()

    if (!badge) return

    await admin
      .from('user_badges')
      .upsert(
        { user_id: userId, badge_id: badge.id },
        { onConflict: 'user_id,badge_id', ignoreDuplicates: true }
      )
  } catch (err) {
    console.error(`Failed to award badge ${badgeSlug}:`, err)
  }
}

export async function checkConversationStarterBadge(
  userId: string
): Promise<void> {
  try {
    const admin = createAdminClient()
    const [{ count: commentCount }, { count: reactionCount }] =
      await Promise.all([
        admin
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
        admin
          .from('reactions')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
      ])

    if ((commentCount ?? 0) + (reactionCount ?? 0) >= 5) {
      await awardBadge(userId, 'conversation-starter')
    }
  } catch (err) {
    console.error('Failed to check conversation-starter badge:', err)
  }
}
