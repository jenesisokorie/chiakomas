import { ShareButton } from '@/components/feed/ShareButton'
import { Container } from '@/components/layout/Container'
import { createClient } from '@/lib/supabase/server'
import type { PostMedia } from '@/types/database'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Feed',
  description:
    'Articles, reflections, videos, and community updates from Chi Akomas.',
}

const PAGE_SIZE = 10

interface FeedPageProps {
  searchParams: Promise<{ q?: string; page?: string }>
}

export default async function FeedPage({
  searchParams,
}: FeedPageProps): Promise<React.JSX.Element> {
  const { q = '', page = '1' } = await searchParams
  const searchQuery = q.trim()
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1)
  const from = (currentPage - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let totalCount = 0
  let posts: Array<{
    id: string
    slug: string
    title: string
    excerpt: string | null
    published_at: string | null
    created_at: string
    author: { full_name: string | null } | null
    post_media: PostMedia[]
  }> = []

  try {
    const supabase = await createClient()
    let query = supabase
      .from('posts')
      .select(
        'id, slug, title, excerpt, published_at, created_at, author:profiles!posts_author_id_fkey(full_name), post_media(id, media_type, public_url, caption, sort_order)',
        { count: 'exact' }
      )
      .eq('status', 'published')

    if (searchQuery) {
      const safe = searchQuery.replace(/[,%()]/g, ' ')
      query = query.or(`title.ilike.%${safe}%,excerpt.ilike.%${safe}%`)
    }

    const { data, count } = await query
      .order('published_at', { ascending: false, nullsFirst: false })
      .range(from, to)

    posts = (data as unknown as typeof posts) ?? []
    totalCount = count ?? 0
  } catch {
    posts = []
    totalCount = 0
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <main
      id="main-content"
      className="min-h-screen bg-zinc-100 pt-28 pb-24 text-zinc-950"
    >
      <Container>
        <div className="mb-12 flex flex-col gap-6 border-b border-zinc-200 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-[0.3em] text-[#A95633]">
              Journal & Updates
            </p>
            <h1 className="mt-2 font-heading text-5xl tracking-[0.05em] text-zinc-950 sm:text-6xl">
              Community Feed
            </h1>
            <p className="mt-2 max-w-2xl font-body text-base text-zinc-600">
              Stories, reflections, and media on masculinity, purpose, and
              faith. Everyone can read—sign in to react, comment, and earn
              badges.
            </p>
          </div>

          <form action="/feed" method="get" className="flex w-full gap-2 md:w-auto">
            <input
              type="search"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search feed..."
              aria-label="Search feed posts"
              className="h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm focus:border-[#A95633] focus:outline-none md:w-64"
            />
            <button
              type="submit"
              className="h-11 shrink-0 border border-zinc-950 bg-zinc-950 px-5 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
            >
              Search
            </button>
          </form>
        </div>

        {posts.length === 0 ? (
          <div className="border border-zinc-200 bg-white p-8 font-body text-sm text-zinc-600">
            No posts published yet. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {posts.map((post) => {
              const sortedMedia = [...(post.post_media ?? [])].sort(
                (a, b) => a.sort_order - b.sort_order
              )
              const lead = sortedMedia[0]
              return (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden border border-zinc-200 bg-white"
                >
                  {lead ? (
                    <Link
                      href={`/feed/${post.slug}`}
                      className="block w-full overflow-hidden bg-zinc-950"
                    >
                      {lead.media_type === 'video' ? (
                        <video
                          src={lead.public_url}
                          controls
                          preload="metadata"
                          className="h-auto w-full"
                        />
                      ) : (
                        <Image
                          src={lead.public_url}
                          alt={lead.caption || post.title}
                          width={0}
                          height={0}
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="h-auto w-full transition-transform duration-300 hover:scale-[1.02]"
                        />
                      )}
                    </Link>
                  ) : null}

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2 font-body text-xs text-zinc-500">
                      <span>{post.author?.full_name || 'Chi Akomas'}</span>
                      <span>
                        {new Date(
                          post.published_at || post.created_at
                        ).toLocaleDateString()}
                      </span>
                    </div>

                    <h2 className="mt-2 font-heading text-3xl tracking-[0.04em] text-zinc-950">
                      <Link
                        href={`/feed/${post.slug}`}
                        className="hover:text-[#A95633]"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    {post.excerpt ? (
                      <p className="mt-2 flex-1 font-body text-sm leading-6 text-zinc-600">
                        {post.excerpt}
                      </p>
                    ) : null}

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                      <Link
                        href={`/feed/${post.slug}`}
                        className="font-body text-xs font-semibold uppercase tracking-[0.16em] text-[#A95633] hover:underline"
                      >
                        Read & Discuss →
                      </Link>
                      <ShareButton
                        path={`/feed/${post.slug}`}
                        title={post.title}
                        imageUrl={
                          sortedMedia.find((m) => m.media_type === 'image')
                            ?.public_url
                        }
                        compact
                      />
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {totalPages > 1 ? (
          <nav
            aria-label="Feed pagination"
            className="mt-12 flex items-center justify-between border-t border-zinc-200 pt-6 font-body text-xs uppercase tracking-[0.16em]"
          >
            {currentPage > 1 ? (
              <Link
                href={`/feed?${new URLSearchParams({
                  ...(searchQuery ? { q: searchQuery } : {}),
                  page: String(currentPage - 1),
                }).toString()}`}
                className="inline-flex h-10 items-center border border-zinc-300 bg-white px-4 text-zinc-800 hover:border-[#A95633] hover:text-[#A95633]"
              >
                ← Previous
              </Link>
            ) : (
              <span />
            )}

            <span className="text-zinc-500">
              Page {currentPage} of {totalPages}
            </span>

            {currentPage < totalPages ? (
              <Link
                href={`/feed?${new URLSearchParams({
                  ...(searchQuery ? { q: searchQuery } : {}),
                  page: String(currentPage + 1),
                }).toString()}`}
                className="inline-flex h-10 items-center border border-zinc-300 bg-white px-4 text-zinc-800 hover:border-[#A95633] hover:text-[#A95633]"
              >
                Next →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Container>
    </main>
  )
}
