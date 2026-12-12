import { createAdminClient } from '@/lib/supabase/admin'

interface AuditEntry {
  actorId: string
  action: string
  targetType: string
  targetId?: string | null
  metadata?: Record<string, unknown>
}

export async function logAuditEvent({
  actorId,
  action,
  targetType,
  targetId = null,
  metadata = {},
}: AuditEntry): Promise<void> {
  try {
    const admin = createAdminClient()
    await admin.from('audit_logs').insert({
      actor_id: actorId,
      action,
      target_type: targetType,
      target_id: targetId,
      metadata,
    })
  } catch (err) {
    console.error('Failed to write audit log:', err)
  }
}
