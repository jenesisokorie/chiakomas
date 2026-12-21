'use server'

import { logAuditEvent } from '@/lib/audit'
import { canManageUsers } from '@/lib/rbac'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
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
  if (!canManageUsers(role)) {
    return { error: 'Only superadmins or admins can manage badges' as const }
  }

  return { userId: user.id, admin: createAdminClient() }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function createBadgeAction(input: {
  name: string
  description: string
  icon: string
}): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    if (!input.name.trim() || !input.description.trim()) {
      return { error: 'Badge name and description are required.' }
    }

    const slug = slugify(input.name) || `badge-${Date.now()}`
    const { error } = await auth.admin.from('badges').insert({
      slug,
      name: input.name.trim(),
      description: input.description.trim(),
      icon: input.icon || 'award',
    })

    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: 'badge.created',
      targetType: 'badge',
      metadata: { slug, name: input.name.trim() },
    })

    revalidatePath('/console/badges')
    return {}
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Failed to create badge',
    }
  }
}

export async function awardBadgeToUserAction(input: {
  userId: string
  badgeId: string
}): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    if (!input.userId || !input.badgeId) {
      return { error: 'Select both a member and a badge.' }
    }

    const { error } = await auth.admin
      .from('user_badges')
      .upsert(
        { user_id: input.userId, badge_id: input.badgeId },
        { onConflict: 'user_id,badge_id', ignoreDuplicates: true }
      )

    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: 'badge.awarded',
      targetType: 'profile',
      targetId: input.userId,
      metadata: { badge_id: input.badgeId },
    })

    revalidatePath('/console/badges')
    revalidatePath('/account')
    return {}
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Failed to award badge',
    }
  }
}
