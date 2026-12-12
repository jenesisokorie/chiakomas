import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function ConsoleOverviewPage(): Promise<React.JSX.Element> {
  const supabase = await createClient()

  const [
    { count: usersCount },
    { count: publishedPostsCount },
    { count: pendingPostsCount },
    { count: waitlistCount },
    { count: flaggedCommentsCount },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending_review'),
    supabase
      .from('audiobook_waitlist')
      .select('*', { count: 'exact', head: true }),
    supabase
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'flagged'),
  ])

  const stats = [
    { label: 'Members', value: usersCount ?? 0, href: '/console/users' },
    {
      label: 'Published Posts',
      value: publishedPostsCount ?? 0,
      href: '/console/posts',
    },
    {
      label: 'Pending Review',
      value: pendingPostsCount ?? 0,
      href: '/console/posts',
    },
    {
      label: 'Flagged Comments',
      value: flaggedCommentsCount ?? 0,
      href: '/console/moderation',
    },
    {
      label: 'Audiobook Waitlist',
      value: waitlistCount ?? 0,
      href: '/console/audiobook',
    },
  ]

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 pb-5">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Workspace
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950 sm:text-5xl">
          Platform Overview
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="border border-zinc-200 bg-white p-6 transition-colors hover:border-[#A95633]"
          >
            <p className="font-body text-xs uppercase tracking-[0.18em] text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-2 font-heading text-5xl text-zinc-950">
              {stat.value}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
