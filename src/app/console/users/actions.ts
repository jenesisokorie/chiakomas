'use server'

import { logAuditEvent } from '@/lib/audit'
import { ALL_ROLES, canAssignRole, canManageUsers } from '@/lib/rbac'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { Profile, UserRole } from '@/types/database'
import { revalidatePath } from 'next/cache'

export async function updateUserRoleAction(
  targetUserId: string,
  newRole: UserRole
): Promise<{ error?: string }> {
  if (!ALL_ROLES.includes(newRole)) {
    return { error: 'Invalid role' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: actor } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .single()

  const actorRole = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canManageUsers(actorRole)) {
    return { error: 'Insufficient permissions' }
  }

  if (!canAssignRole(actorRole, newRole)) {
    return { error: 'Only superadmin can assign admin or superadmin roles' }
  }

  const admin = createAdminClient()
  const { data: target } = await admin
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .single()

  if (!target) return { error: 'User not found' }

  if (
    (target.role === 'superadmin' || target.role === 'admin') &&
    actorRole !== 'superadmin'
  ) {
    return { error: 'Only superadmin can modify admin or superadmin accounts' }
  }

  const { error } = await admin
    .from('profiles')
    .update({ role: newRole })
    .eq('id', targetUserId)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: user.id,
    action: 'user.role_updated',
    targetType: 'profile',
    targetId: targetUserId,
    metadata: { previous_role: target.role, new_role: newRole },
  })

  revalidatePath('/console/users')
  return {}
}

export async function toggleUserSuspensionAction(
  targetUserId: string,
  suspend: boolean
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  if (user.id === targetUserId) {
    return { error: 'You cannot suspend your own account' }
  }

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const actorRole = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canManageUsers(actorRole)) {
    return { error: 'Insufficient permissions' }
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('profiles')
    .update({ is_suspended: suspend })
    .eq('id', targetUserId)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: user.id,
    action: suspend ? 'user.suspended' : 'user.unsuspended',
    targetType: 'profile',
    targetId: targetUserId,
  })

  revalidatePath('/console/users')
  return {}
}
