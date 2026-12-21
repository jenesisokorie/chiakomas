import type { BadgeInfo } from '@/components/badges/BadgeIconList'
import { createClient } from '@/lib/supabase/server'

export interface PublicComment {
  id: string
  userId: string
  parent_id: string | null
  body: string
  created_at: string
  authorName: string
  authorBadges: BadgeInfo[]
}

export interface PublicReview {
  id: string
  userId: string
  rating: number
  title: string | null
  body: string | null
  created_at: string
  authorName: string
  authorBadges: BadgeInfo[]
}

export interface ReactionSummary {
  like: number
  love: number
  insightful: number
  userReactions: Array<'like' | 'love' | 'insightful'>
}

export async function getEngagementData(input: {
  targetType: 'post' | 'book' | 'chapter' | 'story' | 'music'
  targetId: string
  includeReviews?: boolean
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: commentRows }, { data: reactionRows }, { data: reviewRows }] =
    await Promise.all([
      supabase
        .from('comments')
        .select(
          'id, user_id, parent_id, body, created_at, author:profiles!comments_user_id_fkey(full_name, username)'
        )
        .eq('target_type', input.targetType)
        .eq('target_id', input.targetId)
        .eq('status', 'visible')
        .order('created_at', { ascending: true }),
      supabase
        .from('reactions')
        .select('user_id, reaction_type')
        .eq('target_type', input.targetType)
        .eq('target_id', input.targetId),
      input.includeReviews
        ? supabase
            .from('reviews')
            .select(
              'id, user_id, rating, title, body, created_at, author:profiles!reviews_user_id_fkey(full_name, username)'
            )
            .eq(
              'target_type',
              input.targetType === 'chapter' ? 'audiobook' : input.targetType
            )
            .eq('target_id', input.targetId)
            .eq('status', 'visible')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ])

  const userIds = Array.from(
    new Set([
      ...(commentRows ?? []).map((c) => c.user_id as string),
      ...(reviewRows ?? []).map((r) => r.user_id as string),
    ])
  )

  const badgeMap = new Map<string, BadgeInfo[]>()
  if (userIds.length > 0) {
    const { data: ubRows } = await supabase
      .from('user_badges')
      .select('user_id, awarded_at, badges(id, slug, name, description, icon)')
      .in('user_id', userIds)

    for (const row of ubRows ?? []) {
      const uid = row.user_id as string
      const badge = row.badges as unknown as {
        id: string
        slug: string
        name: string
        description: string
        icon: string
      } | null
      if (badge) {
        const list = badgeMap.get(uid) ?? []
        list.push({
          ...badge,
          awardedAt: row.awarded_at as string,
        })
        badgeMap.set(uid, list)
      }
    }
  }

  const comments: PublicComment[] = (commentRows ?? []).map((c) => {
    const author = c.author as unknown as {
      full_name: string | null
      username: string | null
    } | null
    return {
      id: c.id as string,
      userId: c.user_id as string,
      parent_id: (c.parent_id as string | null) ?? null,
      body: c.body as string,
      created_at: c.created_at as string,
      authorName: author?.full_name || author?.username || 'Community Member',
      authorBadges: badgeMap.get(c.user_id as string) ?? [],
    }
  })

  const reviews: PublicReview[] = (reviewRows ?? []).map((r) => {
    const author = r.author as unknown as {
      full_name: string | null
      username: string | null
    } | null
    return {
      id: r.id as string,
      userId: r.user_id as string,
      rating: r.rating as number,
      title: (r.title as string | null) ?? null,
      body: (r.body as string | null) ?? null,
      created_at: r.created_at as string,
      authorName: author?.full_name || author?.username || 'Community Member',
      authorBadges: badgeMap.get(r.user_id as string) ?? [],
    }
  })

  const reactions: ReactionSummary = {
    like: 0,
    love: 0,
    insightful: 0,
    userReactions: [],
  }

  for (const r of reactionRows ?? []) {
    const type = r.reaction_type as 'like' | 'love' | 'insightful'
    if (type in reactions) {
      reactions[type] += 1
      if (user && r.user_id === user.id) {
        reactions.userReactions.push(type)
      }
    }
  }

  return {
    isAuthenticated: Boolean(user),
    currentUserId: user?.id ?? null,
    comments,
    reviews,
    reactions,
  }
}
