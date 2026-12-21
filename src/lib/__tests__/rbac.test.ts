import {
  canAssignRole,
  canCreatePosts,
  canManageUsers,
  canModerateContent,
  canReviewPosts,
  canViewAuditLogs,
  isStaffRole,
} from '@/lib/rbac'

describe('RBAC helpers', () => {
  it('identifies staff roles vs normal user', () => {
    expect(isStaffRole('superadmin')).toBe(true)
    expect(isStaffRole('creator')).toBe(true)
    expect(isStaffRole('reviewer')).toBe(true)
    expect(isStaffRole('user')).toBe(false)
    expect(isStaffRole(null)).toBe(false)
  })

  it('restricts admin/superadmin assignment to superadmin only', () => {
    expect(canAssignRole('superadmin', 'superadmin')).toBe(true)
    expect(canAssignRole('superadmin', 'admin')).toBe(true)
    expect(canAssignRole('admin', 'superadmin')).toBe(false)
    expect(canAssignRole('admin', 'admin')).toBe(false)
    expect(canAssignRole('admin', 'creator')).toBe(true)
    expect(canAssignRole('moderator', 'creator')).toBe(false)
  })

  it('enforces feature permissions per role', () => {
    expect(canManageUsers('admin')).toBe(true)
    expect(canManageUsers('moderator')).toBe(false)

    expect(canCreatePosts('creator')).toBe(true)
    expect(canCreatePosts('reviewer')).toBe(false)

    expect(canReviewPosts('reviewer')).toBe(true)
    expect(canReviewPosts('creator')).toBe(false)

    expect(canModerateContent('moderator')).toBe(true)
    expect(canModerateContent('auditor')).toBe(false)

    expect(canViewAuditLogs('auditor')).toBe(true)
    expect(canViewAuditLogs('superadmin')).toBe(true)
    expect(canViewAuditLogs('admin')).toBe(false)
  })
})
