import { createClient as createPublicSupabase } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import sharp from 'sharp'

export const runtime = 'nodejs'

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params
  const cleanSlug = slug.replace(/\.jpg$/i, '')

  let imageBuffer: Buffer | null = null

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (url && anonKey) {
      const supabase = createPublicSupabase(url, anonKey)
      const { data: post } = await supabase
        .from('posts')
        .select('post_media(media_type, public_url, sort_order)')
        .eq('slug', cleanSlug)
        .eq('status', 'published')
        .maybeSingle()

      const media = (
        (post?.post_media as unknown as Array<{
          media_type: string
          public_url: string
          sort_order: number
        }> | null) ?? []
      ).sort((a, b) => a.sort_order - b.sort_order)

      const rawImage = media.find((m) => m.media_type === 'image')?.public_url
      if (rawImage) {
        const res = await fetch(rawImage, {
          signal: AbortSignal.timeout(4500),
        })
        if (res.ok) {
          const arr = await res.arrayBuffer()
          imageBuffer = Buffer.from(arr)
        }
      }
    }
  } catch {
    imageBuffer = null
  }

  if (!imageBuffer) {
    const fallbackPath = path.join(
      process.cwd(),
      'public',
      'images',
      'og',
      'chi-akomas-og.jpg'
    )
    imageBuffer = await readFile(fallbackPath)
  }

  const optimized = await sharp(imageBuffer)
    .rotate()
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 72, progressive: false })
    .toBuffer()

  return new NextResponse(new Uint8Array(optimized), {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(optimized.byteLength),
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  })
}
