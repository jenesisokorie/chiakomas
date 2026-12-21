import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/server'
import type { PostMedia } from '@/types/database'
import Image from 'next/image'
import Link from 'next/link'

export async function FeedPreview(): Promise<React.JSX.Element> {
  let posts: Array<{
    id: string
    slug: string
    title: string
    excerpt: string | null
    published_at: string | null
    created_at: string
    post_media: PostMedia[]
  }> = []

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('posts')
      .select(
        'id, slug, title, excerpt, published_at, created_at, post_media(id, media_type, public_url, caption, sort_order)'
      )
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(3)

    posts = (data as unknown as typeof posts) ?? []
  } catch {
    posts = []
  }

  return (
    <section
      id="feed-preview"
      className="scroll-mt-20 bg-white py-24 text-zinc-950"
    >
      <Container>
        <div className="flex flex-col gap-6 border-b border-zinc-200 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-[0.3em] text-[#A95633]">
              Journal & Community
            </p>
            <h2 className="mt-3 font-heading text-5xl leading-none tracking-[0.04em] sm:text-6xl">
              LATEST FROM THE FEED
            </h2>
            <p className="mt-3 max-w-xl font-body text-base leading-7 text-zinc-600">
              Read reflections, watch clips, leave reactions, and join the
              conversation with the community.
            </p>
          </div>

          <Button href="/feed" tone="light">
            Explore Feed →
          </Button>
        </div>

        {posts.length === 0 ? (
          <div className="mt-10 border border-zinc-200 bg-zinc-50 p-8 text-center">
            <p className="font-body text-sm text-zinc-600">
              Visit the Community Feed for new stories, reflections, and
              updates.
            </p>
            <Link
              href="/feed"
              className="mt-3 inline-block font-body text-xs font-semibold uppercase tracking-[0.16em] text-[#A95633] hover:underline"
            >
              Go to Feed →
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {posts.map((post) => {
              const sorted = [...(post.post_media ?? [])].sort(
                (a, b) => a.sort_order - b.sort_order
              )
              const lead = sorted[0]
              return (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden border border-zinc-200 bg-zinc-50"
                >
                  {lead ? (
                    <Link
                      href={`/feed/${post.slug}`}
                      className="block w-full overflow-hidden bg-zinc-950"
                    >
                      {lead.media_type === 'video' ? (
                        <video
                          src={lead.public_url}
                          preload="metadata"
                          className="h-auto w-full"
                        />
                      ) : (
                        <Image
                          src={lead.public_url}
                          alt={lead.caption || post.title}
                          width={0}
                          height={0}
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="h-auto w-full transition-transform duration-300 hover:scale-[1.02]"
                        />
                      )}
                    </Link>
                  ) : null}

                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-body text-xs text-zinc-500">
                      {new Date(
                        post.published_at || post.created_at
                      ).toLocaleDateString()}
                    </p>
                    <h3 className="mt-1.5 font-heading text-2xl tracking-[0.04em] text-zinc-950">
                      <Link
                        href={`/feed/${post.slug}`}
                        className="hover:text-[#A95633]"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    {post.excerpt ? (
                      <p className="mt-2 flex-1 font-body text-sm leading-6 text-zinc-600 line-clamp-3">
                        {post.excerpt}
                      </p>
                    ) : null}
                    <Link
                      href={`/feed/${post.slug}`}
                      className="mt-4 font-body text-xs font-semibold uppercase tracking-[0.16em] text-[#A95633] hover:underline"
                    >
                      Read & Discuss →
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </Container>
    </section>
  )
}
