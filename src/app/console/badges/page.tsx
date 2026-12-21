import { BadgesManager } from '@/components/console/BadgesManager'
import { canManageUsers } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleBadgesPage(): Promise<React.JSX.Element> {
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
  if (!role || !canManageUsers(role)) {
    redirect('/console')
  }

  const [{ data: badges }, { data: members }] = await Promise.all([
    supabase
      .from('badges')
      .select('id, slug, name, description, icon')
      .order('created_at', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, full_name, email')
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Community
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Achievement Badges
        </h1>
      </div>

      <BadgesManager badges={badges ?? []} members={members ?? []} />
    </div>
  )
}
