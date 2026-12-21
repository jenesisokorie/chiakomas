'use server'

import { awardBadge, checkConversationStarterBadge } from '@/lib/badges'
import { findBlockedWord } from '@/lib/moderation'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function postCommentAction(input: {
  targetType: 'post' | 'book' | 'chapter' | 'story' | 'music'
  targetId: string
  parentId?: string | null
  body: string
  revalidateTarget: string
}): Promise<{ error?: string; commentId?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to comment.' }

  const trimmed = input.body.trim()
  if (!trimmed) return { error: 'Comment cannot be empty.' }
  if (trimmed.length > 2000) {
    return { error: 'Comment must be 2000 characters or fewer.' }
  }

  const blocked = await findBlockedWord(trimmed)
  if (blocked) {
    return {
      error:
        'Your comment contains language that is not permitted in this community.',
    }
  }

  const { data, error } = await supabase
    .from('comments')
    .insert({
      user_id: user.id,
      target_type: input.targetType,
      target_id: input.targetId,
      parent_id: input.parentId ?? null,
      body: trimmed,
      status: 'visible',
    })
    .select('id')
    .single()

  if (error || !data) {
    return { error: error?.message ?? 'Unable to post comment.' }
  }

  await awardBadge(user.id, 'first-comment')
  if (input.targetType === 'story') await awardBadge(user.id, 'story-reader')
  if (input.targetType === 'music') await awardBadge(user.id, 'music-reviewer')
  await checkConversationStarterBadge(user.id)

  revalidatePath(input.revalidateTarget)
  return { commentId: data.id }
}

export async function toggleReactionAction(input: {
  targetType: 'post' | 'book' | 'comment' | 'review' | 'chapter' | 'story' | 'music'
  targetId: string
  reactionType: 'like' | 'love' | 'insightful'
  revalidateTarget: string
}): Promise<{ error?: string; active?: boolean }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to react.' }

  const { data: existing } = await supabase
    .from('reactions')
    .select('id')
    .eq('user_id', user.id)
    .eq('target_type', input.targetType)
    .eq('target_id', input.targetId)
    .eq('reaction_type', input.reactionType)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('reactions')
      .delete()
      .eq('id', existing.id)
    if (error) return { error: error.message }
    revalidatePath(input.revalidateTarget)
    return { active: false }
  }

  const { error } = await supabase.from('reactions').insert({
    user_id: user.id,
    target_type: input.targetType,
    target_id: input.targetId,
    reaction_type: input.reactionType,
  })

  if (error) return { error: error.message }

  await checkConversationStarterBadge(user.id)
  revalidatePath(input.revalidateTarget)
  return { active: true }
}

export async function submitReviewAction(input: {
  targetType: 'book' | 'audiobook' | 'post' | 'story' | 'music'
  targetId: string
  rating: number
  title?: string
  body?: string
  revalidateTarget: string
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to leave a review.' }

  if (input.rating < 1 || input.rating > 5) {
    return { error: 'Rating must be between 1 and 5 stars.' }
  }

  const combined = `${input.title ?? ''} ${input.body ?? ''}`.trim()
  if (combined) {
    const blocked = await findBlockedWord(combined)
    if (blocked) {
      return {
        error:
          'Your review contains language that is not permitted in this community.',
      }
    }
  }

  const { error } = await supabase.from('reviews').upsert(
    {
      user_id: user.id,
      target_type: input.targetType,
      target_id: input.targetId,
      rating: input.rating,
      title: input.title?.trim() || null,
      body: input.body?.trim() || null,
      status: 'visible',
    },
    { onConflict: 'user_id,target_type,target_id' }
  )

  if (error) return { error: error.message }

  await awardBadge(user.id, 'book-reviewer')
  if (input.targetType === 'story') await awardBadge(user.id, 'story-reader')
  if (input.targetType === 'music') await awardBadge(user.id, 'music-reviewer')
  revalidatePath(input.revalidateTarget)
  return {}
}

export async function updateCommentAction(input: {
  commentId: string
  body: string
  revalidateTarget: string
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to edit your comment.' }

  const trimmed = input.body.trim()
  if (!trimmed) return { error: 'Comment cannot be empty.' }
  if (trimmed.length > 2000) {
    return { error: 'Comment must be 2000 characters or fewer.' }
  }

  const blocked = await findBlockedWord(trimmed)
  if (blocked) {
    return {
      error:
        'Your comment contains language that is not permitted in this community.',
    }
  }

  const { error } = await supabase
    .from('comments')
    .update({ body: trimmed })
    .eq('id', input.commentId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath(input.revalidateTarget)
  return {}
}

export async function deleteOwnCommentAction(input: {
  commentId: string
  revalidateTarget: string
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to delete your comment.' }

  const { error } = await supabase
    .from('comments')
    .delete()
    .eq('id', input.commentId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath(input.revalidateTarget)
  return {}
}

export async function deleteOwnReviewAction(input: {
  reviewId: string
  revalidateTarget: string
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to delete your review.' }

  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', input.reviewId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath(input.revalidateTarget)
  return {}
}
