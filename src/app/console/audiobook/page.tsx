import { canCreatePosts } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleAudiobookPage(): Promise<React.JSX.Element> {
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
  if (!role || !canCreatePosts(role)) {
    redirect('/console')
  }

  const [{ data: audiobooks }, { data: chapters }, { data: waitlist }] =
    await Promise.all([
      supabase.from('audiobooks').select('*').order('created_at'),
      supabase
        .from('audiobook_chapters')
        .select('*')
        .order('chapter_number', { ascending: true }),
      supabase
        .from('audiobook_waitlist')
        .select('id, email, created_at')
        .order('created_at', { ascending: false })
        .limit(50),
    ])

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Audio Production
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Audiobook & Waitlist
        </h1>
      </div>

      <section className="space-y-4">
        {(audiobooks ?? []).map((book) => (
          <div
            key={book.id}
            className="border border-zinc-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-3xl text-zinc-950">
                {book.title}
              </h2>
              <span className="border border-[#A95633] px-2.5 py-0.5 font-body text-xs uppercase tracking-[0.14em] text-[#A95633]">
                {String(book.status).replace('_', ' ')}
              </span>
            </div>
            <p className="mt-2 font-body text-sm text-zinc-600">
              {book.description}
            </p>
          </div>
        ))}
      </section>

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Chapters ({chapters?.length ?? 0})
        </h2>
        {(chapters ?? []).length === 0 ? (
          <p className="mt-2 font-body text-sm text-zinc-600">
            No chapters uploaded yet. Chapters will appear here as audio
            production progresses.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-200">
            {(chapters ?? []).map((ch) => (
              <li
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 font-body text-sm"
              >
                <span>
                  Chapter {ch.chapter_number}: {ch.title}
                </span>
                <span className="text-xs uppercase tracking-[0.12em] text-zinc-600">
                  {ch.coin_cost} coins · {ch.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Waitlist Subscribers ({waitlist?.length ?? 0})
        </h2>
        {(waitlist ?? []).length === 0 ? (
          <p className="mt-2 font-body text-sm text-zinc-600">
            No waitlist signups yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-200">
            {(waitlist ?? []).map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 font-body text-sm"
              >
                <span className="break-all">{entry.email}</span>
                <span className="text-xs text-zinc-500">
                  {new Date(entry.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
