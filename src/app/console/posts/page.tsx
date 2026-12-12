import { PostsStudio } from '@/components/console/PostsStudio'
import { canCreatePosts, canReviewPosts } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Post, PostMedia, Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsolePostsPage(): Promise<React.JSX.Element> {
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
  if (!role || (!canCreatePosts(role) && !canReviewPosts(role))) {
    redirect('/console')
  }

  let query = supabase
    .from('posts')
    .select(
      '*, author:profiles!posts_author_id_fkey(full_name, email), post_media(id, post_id, media_type, storage_path, public_url, caption, sort_order)'
    )
    .order('created_at', { ascending: false })
    .limit(50)

  if (!canReviewPosts(role)) {
    query = query.eq('author_id', user.id)
  }

  const { data: posts } = await query

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Editorial
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Posts & Review Studio
        </h1>
      </div>

      <PostsStudio
        posts={
          (posts as Array<
            Post & {
              author?: { full_name: string | null; email: string } | null
              post_media?: PostMedia[]
            }
          > | null) ?? []
        }
        role={role}
        canCreate={canCreatePosts(role)}
        canReview={canReviewPosts(role)}
        userId={user.id}
      />
    </div>
  )
}
