import { musicTracks, type MusicTrack } from '@/data/music'
import { stories } from '@/data/stories'
import { createClient } from '@/lib/supabase/server'
import type { Story } from '@/types'

export async function getCatalogBooks(): Promise<Story[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('catalog_books')
      .select('id, slug, title, excerpt, image_url, reading_time, content')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })

    if (error || !data || data.length === 0) {
      return stories
    }

    return data.map((row) => {
      const staticMatch = stories.find((s) => s.slug === row.slug)
      return {
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        excerpt: row.excerpt as string,
        image: row.image_url as string,
        readingTime: (row.reading_time as number) ?? 2,
        content:
          (row.content as string)?.trim() ||
          staticMatch?.content ||
          (row.excerpt as string),
      }
    })
  } catch {
    return stories
  }
}

export async function getCatalogBookBySlug(
  slug: string
): Promise<Story | undefined> {
  const all = await getCatalogBooks()
  return all.find((s) => s.slug === slug)
}

export async function getCatalogMusic(): Promise<MusicTrack[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('catalog_music')
      .select(
        'id, slug, title, excerpt, image_url, release_year, spotify_url, apple_music_url, youtube_url, audiomack_url'
      )
      .eq('is_published', true)
      .order('sort_order', { ascending: true })

    if (error || !data || data.length === 0) {
      return musicTracks
    }

    return data.map((row) => ({
      id: row.id as string,
      slug: row.slug as string,
      title: row.title as string,
      excerpt: row.excerpt as string,
      image: row.image_url as string,
      releaseYear: (row.release_year as string) || '2026',
      platforms: {
        spotify: (row.spotify_url as string | null) ?? undefined,
        appleMusic: (row.apple_music_url as string | null) ?? undefined,
        youtube: (row.youtube_url as string | null) ?? undefined,
        audiomack: (row.audiomack_url as string | null) ?? undefined,
      },
    }))
  } catch {
    return musicTracks
  }
}

export async function getCatalogMusicBySlug(
  slug: string
): Promise<MusicTrack | undefined> {
  const all = await getCatalogMusic()
  return all.find((t) => t.slug === slug)
}
