import { ConsoleShell } from '@/components/console/ConsoleShell'
import { isStaffRole } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

export const dynamic = 'force-dynamic'

export default async function ConsoleLayout({
  children,
}: {
  children: ReactNode
}): Promise<React.JSX.Element> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/console')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_suspended')
    .eq('id', user.id)
    .single()

  const typedProfile = profile as Pick<
    Profile,
    'id' | 'email' | 'full_name' | 'role' | 'is_suspended'
  > | null

  if (
    !typedProfile ||
    typedProfile.is_suspended ||
    !isStaffRole(typedProfile.role)
  ) {
    redirect('/account')
  }

  return (
    <ConsoleShell
      role={typedProfile.role}
      displayName={typedProfile.full_name || typedProfile.email}
    >
      {children}
    </ConsoleShell>
  )
}
