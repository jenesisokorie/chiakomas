import { ModerationPanel } from '@/components/console/ModerationPanel'
import { canModerateContent } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleModerationPage(): Promise<React.JSX.Element> {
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
  if (!role || !canModerateContent(role)) {
    redirect('/console')
  }

  const [{ data: blockedWords }, { data: comments }, { data: reviews }] =
    await Promise.all([
      supabase.from('blocked_words').select('id, word').order('word'),
      supabase
        .from('comments')
        .select(
          'id, body, status, target_type, created_at, author:profiles!comments_user_id_fkey(full_name, email)'
        )
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('reviews')
        .select(
          'id, rating, title, body, created_at, author:profiles!reviews_user_id_fkey(full_name, email)'
        )
        .order('created_at', { ascending: false })
        .limit(40),
    ])

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Community Safety
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Moderation & Auto-Filter
        </h1>
      </div>

      <ModerationPanel
        blockedWords={blockedWords ?? []}
        comments={
          (comments as unknown as Array<{
            id: string
            body: string
            status: string
            target_type: string
            created_at: string
            author?: { full_name: string | null; email: string } | null
          }>) ?? []
        }
        reviews={
          (reviews as unknown as Array<{
            id: string
            rating: number
            title: string | null
            body: string | null
            created_at: string
            author?: { full_name: string | null; email: string } | null
          }>) ?? []
        }
      />
    </div>
  )
}
