import type { UserRole } from '@/types/database'

export const STAFF_ROLES: readonly UserRole[] = [
  'superadmin',
  'admin',
  'moderator',
  'reviewer',
  'auditor',
  'creator',
]

export const ALL_ROLES: readonly UserRole[] = [
  'superadmin',
  'admin',
  'moderator',
  'reviewer',
  'auditor',
  'creator',
  'user',
]

export function isStaffRole(role: UserRole | null | undefined): boolean {
  return Boolean(role && STAFF_ROLES.includes(role))
}

export function canManageUsers(role: UserRole | null | undefined): boolean {
  return role === 'superadmin' || role === 'admin'
}

export function canAssignRole(
  actorRole: UserRole | null | undefined,
  targetRole: UserRole
): boolean {
  if (actorRole === 'superadmin') return true
  if (actorRole === 'admin') {
    return targetRole !== 'superadmin' && targetRole !== 'admin'
  }
  return false
}

export function canCreatePosts(role: UserRole | null | undefined): boolean {
  return role === 'superadmin' || role === 'admin' || role === 'creator'
}

export function canReviewPosts(role: UserRole | null | undefined): boolean {
  return role === 'superadmin' || role === 'admin' || role === 'reviewer'
}

export function canModerateContent(role: UserRole | null | undefined): boolean {
  return role === 'superadmin' || role === 'admin' || role === 'moderator'
}

export function canViewAuditLogs(role: UserRole | null | undefined): boolean {
  return role === 'superadmin' || role === 'auditor'
}
