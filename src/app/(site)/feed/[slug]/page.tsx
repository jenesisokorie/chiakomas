import { EngagementSection } from '@/components/engagement/EngagementSection'
import { ShareButton } from '@/components/feed/ShareButton'
import { Container } from '@/components/layout/Container'
import { LoopNavigator } from '@/components/navigation/LoopNavigator'
import { getEngagementData } from '@/lib/engagement'
import { getScaledImageDimensions } from '@/lib/image-dimensions'
import { createClient } from '@/lib/supabase/server'
import type { PostMedia } from '@/types/database'
import { createClient as createPublicSupabase } from '@supabase/supabase-js'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

interface FeedPostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: FeedPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.chiakomas.com'

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !anonKey) return { title: 'Community Feed' }

    const supabase = createPublicSupabase(url, anonKey)
    const { data: post } = await supabase
      .from('posts')
      .select('title, excerpt, post_media(media_type, public_url, sort_order)')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle()

    if (!post) return { title: 'Post Not Found' }

    const media = (
      (post.post_media as unknown as PostMedia[] | null) ?? []
    ).sort((a, b) => a.sort_order - b.sort_order)
    const rawImage = media.find((m) => m.media_type === 'image')?.public_url
    const dims = rawImage
      ? await getScaledImageDimensions(rawImage, 800)
      : { width: 862, height: 1200 }

    const ogImageUrl = new URL(`/og/feed/${slug}.jpg`, siteUrl).toString()

    return {
      title: post.title,
      description: post.excerpt || post.title,
      openGraph: {
        title: post.title,
        description: post.excerpt || post.title,
        type: 'article',
        images: [
          {
            url: ogImageUrl,
            ...(dims ? { width: dims.width, height: dims.height } : {}),
            type: 'image/jpeg',
            alt: post.title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description: post.excerpt || post.title,
        images: [ogImageUrl],
      },
    }
  } catch {
    return { title: 'Community Feed' }
  }
}

export default async function FeedPostPage({
  params,
}: FeedPostPageProps): Promise<React.JSX.Element> {
  const { slug } = await params

  const supabase = await createClient()
  const [{ data: post }, { data: allPosts }] = await Promise.all([
    supabase
      .from('posts')
      .select(
        'id, slug, title, excerpt, body, published_at, created_at, author:profiles!posts_author_id_fkey(full_name), post_media(id, media_type, public_url, caption, sort_order)'
      )
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle(),
    supabase
      .from('posts')
      .select('slug, title')
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(100),
  ])

  if (!post) {
    notFound()
  }

  const orderedPosts = allPosts ?? []
  const currentIndex = orderedPosts.findIndex((p) => p.slug === post.slug)
  const prevPost =
    orderedPosts.length > 1 && currentIndex !== -1
      ? orderedPosts[
          (currentIndex - 1 + orderedPosts.length) % orderedPosts.length
        ]
      : null
  const nextPost =
    orderedPosts.length > 1 && currentIndex !== -1
      ? orderedPosts[(currentIndex + 1) % orderedPosts.length]
      : null

  const engagement = await getEngagementData({
    targetType: 'post',
    targetId: post.id,
    includeReviews: false,
  })

  const media = (
    (post.post_media as unknown as PostMedia[] | null) ?? []
  ).sort((a, b) => a.sort_order - b.sort_order)
  const authorName =
    (post.author as unknown as { full_name: string | null } | null)
      ?.full_name || 'Chi Akomas'

  const content = (
    <main
      id="main-content"
      className="min-h-screen bg-zinc-100 pt-28 pb-16 text-zinc-950"
    >
      <Container>
        <div className="mx-auto max-w-3xl space-y-8">
          <div>
            <Link
              href="/feed"
              className="font-body text-xs uppercase tracking-[0.18em] text-zinc-600 hover:text-[#A95633]"
            >
              ← Back to Feed
            </Link>

            <h1 className="mt-4 font-heading text-5xl leading-none tracking-[0.04em] text-zinc-950 sm:text-6xl">
              {post.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
              <div className="font-body text-sm text-zinc-600">
                <span>By {authorName}</span>
                <span className="mx-2">·</span>
                <span>
                  {new Date(
                    post.published_at || post.created_at
                  ).toLocaleDateString()}
                </span>
              </div>
              <ShareButton path={`/feed/${post.slug}`} title={post.title} />
            </div>
          </div>

          {media.length > 0 ? (
            <div className="space-y-4">
              {media.map((item) => (
                <figure
                  key={item.id}
                  className="overflow-hidden border border-zinc-200 bg-black"
                >
                  {item.media_type === 'video' ? (
                    <video
                      src={item.public_url}
                      controls
                      preload="metadata"
                      className="h-auto w-full"
                    />
                  ) : (
                    <Image
                      src={item.public_url}
                      alt={item.caption || post.title}
                      width={0}
                      height={0}
                      sizes="(max-width: 768px) 100vw, 768px"
                      className="h-auto w-full"
                    />
                  )}
                  {item.caption ? (
                    <figcaption className="bg-white px-4 py-2 font-body text-xs text-zinc-600">
                      {item.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}

          <div className="border border-zinc-200 bg-white p-6 font-body text-base leading-8 text-zinc-800 whitespace-pre-line sm:p-8">
            {post.body}
          </div>

          <EngagementSection
            targetType="post"
            targetId={post.id}
            revalidateTarget={`/feed/${post.slug}`}
            sharePath={`/feed/${post.slug}`}
            isAuthenticated={engagement.isAuthenticated}
            currentUserId={engagement.currentUserId}
            reactions={engagement.reactions}
            comments={engagement.comments}
          />
        </div>
      </Container>
    </main>
  )

  if (prevPost && nextPost) {
    return (
      <div className="bg-zinc-100">
        <LoopNavigator
          prevHref={`/feed/${prevPost.slug}`}
          prevLabel={prevPost.title}
          nextHref={`/feed/${nextPost.slug}`}
          nextLabel={nextPost.title}
        >
          {content}
        </LoopNavigator>
      </div>
    )
  }

  return content
}
