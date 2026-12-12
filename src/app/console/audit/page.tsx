import { canViewAuditLogs } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleAuditPage(): Promise<React.JSX.Element> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!role || !canViewAuditLogs(role)) {
    redirect('/console')
  }

  const { data: logs } = await supabase
    .from('audit_logs')
    .select(
      'id, action, target_type, target_id, metadata, created_at, actor:profiles!audit_logs_actor_id_fkey(full_name, email)'
    )
    .order('created_at', { ascending: false })
    .limit(100)

  const rows =
    (logs as unknown as Array<{
      id: string
      action: string
      target_type: string
      target_id: string | null
      metadata: Record<string, unknown>
      created_at: string
      actor?: { full_name: string | null; email: string } | null
    }>) ?? []

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Compliance
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Audit Logs
        </h1>
      </div>

      {rows.length === 0 ? (
        <p className="border border-zinc-200 bg-white p-6 font-body text-sm text-zinc-600">
          No audit events recorded yet.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((log) => (
            <div
              key={log.id}
              className="border border-zinc-200 bg-white p-4 font-body text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-zinc-950">
                  {log.action}
                </span>
                <span className="text-xs text-zinc-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-600">
                Actor: {log.actor?.full_name || log.actor?.email || 'System'} ·
                Target: {log.target_type}
                {log.target_id ? ` (${log.target_id})` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
