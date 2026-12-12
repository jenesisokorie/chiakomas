'use server'

import { logAuditEvent } from '@/lib/audit'
import { canModerateContent } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { revalidatePath } from 'next/cache'

async function requireModerator() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' as const }

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canModerateContent(role)) {
    return { error: 'Insufficient permissions' as const }
  }

  return { supabase, userId: user.id }
}

export async function addBlockedWordAction(
  word: string
): Promise<{ error?: string }> {
  const clean = word.trim().toLowerCase()
  if (!clean) return { error: 'Word cannot be empty' }

  const auth = await requireModerator()
  if ('error' in auth) return { error: auth.error }

  const { error } = await auth.supabase
    .from('blocked_words')
    .insert({ word: clean, created_by: auth.userId })

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: auth.userId,
    action: 'moderation.blocked_word_added',
    targetType: 'blocked_word',
    metadata: { word: clean },
  })

  revalidatePath('/console/moderation')
  return {}
}

export async function removeBlockedWordAction(
  id: string
): Promise<{ error?: string }> {
  const auth = await requireModerator()
  if ('error' in auth) return { error: auth.error }

  const { error } = await auth.supabase
    .from('blocked_words')
    .delete()
    .eq('id', id)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: auth.userId,
    action: 'moderation.blocked_word_removed',
    targetType: 'blocked_word',
    targetId: id,
  })

  revalidatePath('/console/moderation')
  return {}
}

export async function deleteCommentAction(
  commentId: string
): Promise<{ error?: string }> {
  const auth = await requireModerator()
  if ('error' in auth) return { error: auth.error }

  const { error } = await auth.supabase
    .from('comments')
    .delete()
    .eq('id', commentId)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: auth.userId,
    action: 'moderation.comment_deleted',
    targetType: 'comment',
    targetId: commentId,
  })

  revalidatePath('/console/moderation')
  revalidatePath('/feed')
  return {}
}

export async function deleteReviewAction(
  reviewId: string
): Promise<{ error?: string }> {
  const auth = await requireModerator()
  if ('error' in auth) return { error: auth.error }

  const { error } = await auth.supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: auth.userId,
    action: 'moderation.review_deleted',
    targetType: 'review',
    targetId: reviewId,
  })

  revalidatePath('/console/moderation')
  revalidatePath('/book')
  return {}
}
