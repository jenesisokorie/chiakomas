'use server'

import { logAuditEvent } from '@/lib/audit'
import { canCreatePosts, canManageUsers, canReviewPosts } from '@/lib/rbac'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { PostStatus, Profile } from '@/types/database'
import { revalidatePath } from 'next/cache'

interface MediaPayload {
  media_type: 'image' | 'video'
  storage_path: string
  public_url: string
  caption?: string
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function createPostAction(input: {
  title: string
  excerpt: string
  body: string
  intent: 'draft' | 'submit' | 'publish'
  media: MediaPayload[]
}): Promise<{ error?: string; slug?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canCreatePosts(role)) {
    return { error: 'Only creators, admins, or superadmins can create posts' }
  }

  if (!input.title.trim() || !input.body.trim()) {
    return { error: 'Title and body are required' }
  }

  if (input.media.length === 0) {
    return { error: 'Each post must include at least one image or video' }
  }

  let status: PostStatus = 'draft'
  if (input.intent === 'publish') {
    status = role === 'superadmin' || role === 'admin' ? 'published' : 'pending_review'
  } else if (input.intent === 'submit') {
    status = 'pending_review'
  }

  const baseSlug = slugify(input.title) || 'post'
  const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`

  const { data: post, error: postError } = await supabase
    .from('posts')
    .insert({
      author_id: user.id,
      slug: uniqueSlug,
      title: input.title.trim(),
      excerpt: input.excerpt.trim() || null,
      body: input.body.trim(),
      status,
      published_at: status === 'published' ? new Date().toISOString() : null,
    })
    .select('id, slug')
    .single()

  if (postError || !post) {
    return { error: postError?.message ?? 'Failed to create post' }
  }

  const mediaRows = input.media.map((m, idx) => ({
    post_id: post.id,
    media_type: m.media_type,
    storage_path: m.storage_path,
    public_url: m.public_url,
    caption: m.caption ?? null,
    sort_order: idx,
  }))

  const { error: mediaError } = await supabase.from('post_media').insert(mediaRows)
  if (mediaError) {
    return { error: mediaError.message }
  }

  await logAuditEvent({
    actorId: user.id,
    action: `post.created.${status}`,
    targetType: 'post',
    targetId: post.id,
    metadata: { slug: post.slug, title: input.title.trim() },
  })

  revalidatePath('/console/posts')
  revalidatePath('/feed')
  return { slug: post.slug }
}

export async function reviewPostAction(input: {
  postId: string
  decision: 'approve' | 'reject'
  reviewNote?: string
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!canReviewPosts(role)) {
    return { error: 'Insufficient permissions to review posts' }
  }

  const nextStatus: PostStatus =
    input.decision === 'approve' ? 'published' : 'rejected'

  const { error } = await supabase
    .from('posts')
    .update({
      status: nextStatus,
      reviewed_by: user.id,
      review_note: input.reviewNote?.trim() || null,
      published_at:
        nextStatus === 'published' ? new Date().toISOString() : null,
    })
    .eq('id', input.postId)

  if (error) return { error: error.message }

  await logAuditEvent({
    actorId: user.id,
    action: `post.reviewed.${input.decision}`,
    targetType: 'post',
    targetId: input.postId,
    metadata: { review_note: input.reviewNote ?? '' },
  })

  revalidatePath('/console/posts')
  revalidatePath('/feed')
  return {}
}

export async function updatePostAction(input: {
  postId: string
  title: string
  excerpt: string
  body: string
  status?: PostStatus
  removedMediaIds?: string[]
  addedMedia?: MediaPayload[]
  mediaUpdates?: Array<{ id: string; caption?: string; sort_order: number }>
}): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const { data: actor } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const role = (actor as Pick<Profile, 'role'> | null)?.role
    const isAdmin = canManageUsers(role)

    const { data: existing } = await supabase
      .from('posts')
      .select(
        'author_id, status, published_at, slug, post_media(id, storage_path, sort_order)'
      )
      .eq('id', input.postId)
      .single()

    if (!existing) return { error: 'Post not found' }

    const isOwnerEditable =
      existing.author_id === user.id &&
      (existing.status === 'draft' ||
        existing.status === 'pending_review' ||
        existing.status === 'rejected')

    if (!isAdmin && !isOwnerEditable) {
      return { error: 'Insufficient permissions to edit this post' }
    }

    if (!input.title.trim() || !input.body.trim()) {
      return { error: 'Title and body are required' }
    }

    const existingMedia =
      (existing.post_media as unknown as Array<{
        id: string
        storage_path: string
        sort_order: number
      }> | null) ?? []
    const removedSet = new Set(input.removedMediaIds ?? [])
    const remainingCount = existingMedia.filter(
      (m) => !removedSet.has(m.id)
    ).length
    const addedMedia = input.addedMedia ?? []

    if (remainingCount + addedMedia.length === 0) {
      return { error: 'Each post must keep at least one image or video' }
    }

    const client = isAdmin ? createAdminClient() : supabase

    // Remove deleted media rows + storage objects
    if (removedSet.size > 0) {
      const toRemove = existingMedia.filter((m) => removedSet.has(m.id))
      const paths = toRemove.map((m) => m.storage_path).filter(Boolean)
      if (paths.length > 0) {
        await client.storage.from('post-media').remove(paths)
      }
      await client
        .from('post_media')
        .delete()
        .in('id', Array.from(removedSet))
        .eq('post_id', input.postId)
    }

    // Add newly uploaded media
    if (addedMedia.length > 0) {
      const maxOrder = existingMedia.reduce(
        (max, m) => Math.max(max, m.sort_order),
        -1
      )
      const rows = addedMedia.map((m, idx) => ({
        post_id: input.postId,
        media_type: m.media_type,
        storage_path: m.storage_path,
        public_url: m.public_url,
        caption: m.caption ?? null,
        sort_order: maxOrder + 1 + idx,
      }))
      const { error: addMediaError } = await client
        .from('post_media')
        .insert(rows)
      if (addMediaError) return { error: addMediaError.message }
    }

    // Update captions & sort order for existing media
    for (const item of input.mediaUpdates ?? []) {
      if (removedSet.has(item.id)) continue
      await client
        .from('post_media')
        .update({
          caption: item.caption?.trim() || null,
          sort_order: item.sort_order,
        })
        .eq('id', item.id)
        .eq('post_id', input.postId)
    }

    const nextStatus =
      isAdmin && input.status ? input.status : (existing.status as PostStatus)

    const { error } = await client
      .from('posts')
      .update({
        title: input.title.trim(),
        excerpt: input.excerpt.trim() || null,
        body: input.body.trim(),
        status: nextStatus,
        published_at:
          nextStatus === 'published'
            ? existing.published_at || new Date().toISOString()
            : existing.published_at,
      })
      .eq('id', input.postId)

    if (error) return { error: error.message }

    await logAuditEvent({
      actorId: user.id,
      action: 'post.updated',
      targetType: 'post',
      targetId: input.postId,
      metadata: { title: input.title.trim(), status: nextStatus },
    })

    revalidatePath('/console/posts')
    revalidatePath('/feed')
    revalidatePath(`/feed/${existing.slug}`)
    return {}
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : 'Unable to update post right now.',
    }
  }
}

export async function deletePostCascadeAction(
  postId: string
): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const { data: actor } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const role = (actor as Pick<Profile, 'role'> | null)?.role
    if (!canManageUsers(role)) {
      return { error: 'Only superadmins or admins can delete posts' }
    }

    const admin = createAdminClient()
    const { data: post } = await admin
      .from('posts')
      .select('id, slug, title, post_media(storage_path)')
      .eq('id', postId)
      .single()

    if (!post) return { error: 'Post not found' }

    // 1. Delete uploaded media files from Supabase Storage
    const storagePaths = (
      (post.post_media as unknown as Array<{ storage_path: string }> | null) ??
      []
    )
      .map((m) => m.storage_path)
      .filter(Boolean)

    if (storagePaths.length > 0) {
      await admin.storage.from('post-media').remove(storagePaths)
    }

    // 2. Cascade delete polymorphic engagement tied to this post
    await Promise.all([
      admin
        .from('comments')
        .delete()
        .eq('target_type', 'post')
        .eq('target_id', postId),
      admin
        .from('reactions')
        .delete()
        .eq('target_type', 'post')
        .eq('target_id', postId),
      admin
        .from('reviews')
        .delete()
        .eq('target_type', 'post')
        .eq('target_id', postId),
    ])

    // 3. Delete post (cascades post_media rows in Postgres)
    const { data: deletedAdmin, error: deleteAdminError } = await admin
      .from('posts')
      .delete()
      .eq('id', postId)
      .select('id')

    if (deleteAdminError || !deletedAdmin || deletedAdmin.length === 0) {
      // Fallback to authenticated staff client if service role key is misconfigured
      const { data: deletedUserClient, error: deleteUserError } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)
        .select('id')

      if (
        deleteUserError ||
        !deletedUserClient ||
        deletedUserClient.length === 0
      ) {
        return {
          error:
            deleteAdminError?.message ||
            deleteUserError?.message ||
            'Post could not be deleted. Verify SUPABASE_SERVICE_ROLE_KEY in .env.local is the secret/service_role key.',
        }
      }
    }

    await logAuditEvent({
      actorId: user.id,
      action: 'post.deleted.cascade',
      targetType: 'post',
      targetId: postId,
      metadata: {
        slug: post.slug,
        title: post.title,
        media_removed: storagePaths.length,
      },
    })

    revalidatePath('/console/posts')
    revalidatePath('/feed')
    revalidatePath(`/feed/${post.slug}`)
    return {}
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : 'Unable to delete post right now.',
    }
  }
}
