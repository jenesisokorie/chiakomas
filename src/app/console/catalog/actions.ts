'use server'

import { logAuditEvent } from '@/lib/audit'
import { canManageUsers } from '@/lib/rbac'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' as const }

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canManageUsers(role)) {
    return { error: 'Only superadmins or admins can manage catalog' as const }
  }

  return { userId: user.id, admin: createAdminClient() }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function upsertCatalogBookAction(input: {
  id?: string
  title: string
  slug?: string
  excerpt: string
  imageUrl: string
  readingTime: number
  content: string
  sortOrder: number
  isPublished: boolean
}): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    if (!input.title.trim() || !input.excerpt.trim() || !input.imageUrl.trim()) {
      return { error: 'Title, excerpt, and cover image URL are required.' }
    }

    const slug = slugify(input.slug || input.title) || `story-${Date.now()}`
    const payload = {
      slug,
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      image_url: input.imageUrl.trim(),
      reading_time: Math.max(1, input.readingTime || 1),
      content: input.content.trim(),
      sort_order: input.sortOrder || 0,
      is_published: input.isPublished,
    }

    const { error } = input.id
      ? await auth.admin.from('catalog_books').update(payload).eq('id', input.id)
      : await auth.admin.from('catalog_books').insert(payload)

    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: input.id ? 'catalog_book.updated' : 'catalog_book.created',
      targetType: 'catalog_book',
      metadata: { slug, title: payload.title },
    })

    revalidatePath('/')
    revalidatePath(`/contos/${slug}`)
    revalidatePath('/console/catalog')
    return {}
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to save book' }
  }
}

export async function deleteCatalogBookAction(
  id: string
): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    const { error } = await auth.admin.from('catalog_books').delete().eq('id', id)
    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: 'catalog_book.deleted',
      targetType: 'catalog_book',
      targetId: id,
    })

    revalidatePath('/')
    revalidatePath('/console/catalog')
    return {}
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to delete' }
  }
}

export async function upsertCatalogMusicAction(input: {
  id?: string
  title: string
  slug?: string
  excerpt: string
  imageUrl: string
  releaseYear: string
  spotifyUrl?: string
  appleMusicUrl?: string
  youtubeUrl?: string
  audiomackUrl?: string
  sortOrder: number
  isPublished: boolean
}): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    if (!input.title.trim() || !input.excerpt.trim() || !input.imageUrl.trim()) {
      return { error: 'Title, excerpt, and cover image URL are required.' }
    }

    const slug = slugify(input.slug || input.title) || `track-${Date.now()}`
    const payload = {
      slug,
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      image_url: input.imageUrl.trim(),
      release_year: input.releaseYear.trim() || '2026',
      spotify_url: input.spotifyUrl?.trim() || null,
      apple_music_url: input.appleMusicUrl?.trim() || null,
      youtube_url: input.youtubeUrl?.trim() || null,
      audiomack_url: input.audiomackUrl?.trim() || null,
      sort_order: input.sortOrder || 0,
      is_published: input.isPublished,
    }

    const { error } = input.id
      ? await auth.admin.from('catalog_music').update(payload).eq('id', input.id)
      : await auth.admin.from('catalog_music').insert(payload)

    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: input.id ? 'catalog_music.updated' : 'catalog_music.created',
      targetType: 'catalog_music',
      metadata: { slug, title: payload.title },
    })

    revalidatePath('/')
    revalidatePath(`/music/${slug}`)
    revalidatePath('/console/catalog')
    return {}
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Failed to save track',
    }
  }
}

export async function deleteCatalogMusicAction(
  id: string
): Promise<{ error?: string }> {
  try {
    const auth = await requireAdmin()
    if ('error' in auth) return { error: auth.error }

    const { error } = await auth.admin.from('catalog_music').delete().eq('id', id)
    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: auth.userId,
      action: 'catalog_music.deleted',
      targetType: 'catalog_music',
      targetId: id,
    })

    revalidatePath('/')
    revalidatePath('/console/catalog')
    return {}
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to delete' }
  }
}
