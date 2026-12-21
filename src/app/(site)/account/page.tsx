import { AccountSettingsForm } from '@/components/account/AccountSettingsForm'
import {
  BadgeIconList,
  type BadgeInfo,
} from '@/components/badges/BadgeIconList'
import { Container } from '@/components/layout/Container'
import { InstallAppButton } from '@/components/pwa/InstallAppButton'
import { isStaffRole } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Badge, Profile } from '@/types/database'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function AccountPage(): Promise<React.JSX.Element> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/account')
  }

  const [{ data: profileData }, { data: walletData }, { data: badgeRows }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase
        .from('coin_wallets')
        .select('balance')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('user_badges')
        .select('awarded_at, badges(id, slug, name, description, icon)')
        .eq('user_id', user.id),
    ])

  const profile: Profile = (profileData as Profile | null) ?? {
    id: user.id,
    email: user.email ?? '',
    full_name: (user.user_metadata?.full_name as string | undefined) ?? null,
    username: null,
    avatar_url: null,
    bio: null,
    role: 'user',
    is_suspended: false,
    created_at: user.created_at,
    updated_at: user.created_at,
  }

  const coins = walletData?.balance ?? 0
  const earnedBadges: BadgeInfo[] = (badgeRows ?? []).flatMap((row) => {
    const b = row.badges as unknown as Badge | null
    if (!b) return []
    return [{ ...b, awardedAt: row.awarded_at as string }]
  })

  return (
    <main
      id="main-content"
      className="min-h-screen bg-zinc-100 pt-28 pb-20 text-zinc-950"
    >
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.full_name || profile.email}
                className="h-16 w-16 rounded-full border border-zinc-300 object-cover"
              />
            ) : null}
            <div>
              <p className="font-body text-xs font-semibold uppercase tracking-[0.28em] text-[#A95633]">
                Member Account
              </p>
              <h1 className="mt-2 font-heading text-5xl tracking-[0.05em] text-zinc-950 sm:text-6xl">
                {profile.full_name || profile.email}
              </h1>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 font-body text-sm text-zinc-600">
              <span className="border border-zinc-300 bg-white px-2.5 py-0.5 text-xs uppercase tracking-[0.15em] text-zinc-800">
                Role: {profile.role}
              </span>
              <span className="border border-zinc-300 bg-white px-2.5 py-0.5 text-xs uppercase tracking-[0.15em] text-zinc-800">
                Coins: {coins}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <InstallAppButton />
            {isStaffRole(profile.role) ? (
              <Link
                href="/console"
                className="inline-flex h-11 items-center border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633]"
              >
                Open Workspace Console
              </Link>
            ) : null}
          </div>
        </div>

        <section className="mb-10 border border-zinc-200 bg-white p-6 sm:p-8">
          <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
            Participation Badges
          </h2>
          {earnedBadges.length === 0 ? (
            <p className="mt-3 font-body text-sm text-zinc-600">
              No badges earned yet. Join discussions on the feed, review Muted
              Masculinity, or join the audiobook waitlist to earn badges.
            </p>
          ) : (
            <div className="mt-5">
              <p className="mb-3 font-body text-xs text-zinc-500">
                Click any badge icon to view its details.
              </p>
              <BadgeIconList badges={earnedBadges} size="md" />
            </div>
          )}
        </section>

        <AccountSettingsForm profile={profile} />
      </Container>
    </main>
  )
}
