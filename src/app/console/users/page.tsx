import { UsersManager } from '@/components/console/UsersManager'
import { canManageUsers } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleUsersPage(): Promise<React.JSX.Element> {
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

  const actorRole = (actor as Pick<Profile, 'role'> | null)?.role
  if (!actorRole || !canManageUsers(actorRole)) {
    redirect('/console')
  }

  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Access Control
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Users & Role Management
        </h1>
      </div>

      <UsersManager
        users={(users as Profile[] | null) ?? []}
        actorRole={actorRole}
        actorId={user.id}
      />
    </div>
  )
}
