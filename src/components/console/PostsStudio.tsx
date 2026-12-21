'use client'

import {
  createPostAction,
  deletePostCascadeAction,
  reviewPostAction,
  updatePostAction,
} from '@/app/console/posts/actions'
import { createClient } from '@/lib/supabase/client'
import type { Post, PostMedia, PostStatus, UserRole } from '@/types/database'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

interface PostRow extends Post {
  author?: { full_name: string | null; email: string } | null
  post_media?: PostMedia[]
}

interface UploadedMedia {
  media_type: 'image' | 'video'
  storage_path: string
  public_url: string
  name: string
}

interface PostsStudioProps {
  posts: PostRow[]
  role: UserRole
  canCreate: boolean
  canReview: boolean
  userId: string
}

export function PostsStudio({
  posts,
  role,
  canCreate,
  canReview,
  userId,
}: PostsStudioProps): React.JSX.Element {
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [body, setBody] = useState('')
  const [media, setMedia] = useState<UploadedMedia[]>([])
  const [uploading, setUploading] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editExcerpt, setEditExcerpt] = useState('')
  const [editBody, setEditBody] = useState('')
  const [editStatus, setEditStatus] = useState<PostStatus>('draft')
  const [editExistingMedia, setEditExistingMedia] = useState<PostMedia[]>([])
  const [removedMediaIds, setRemovedMediaIds] = useState<string[]>([])
  const [editAddedMedia, setEditAddedMedia] = useState<UploadedMedia[]>([])
  const [editUploading, setEditUploading] = useState(false)

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const isAdmin = role === 'superadmin' || role === 'admin'

  async function uploadFiles(
    files: FileList | null,
    onDone: (items: UploadedMedia[]) => void,
    setBusy: (v: boolean) => void
  ) {
    if (!files || files.length === 0) return
    setFeedback(null)
    setBusy(true)
    try {
      const supabase = createClient()
      const uploaded: UploadedMedia[] = []

      for (const file of Array.from(files)) {
        const isVideo = file.type.startsWith('video/')
        const isImage = file.type.startsWith('image/')
        if (!isVideo && !isImage) {
          setFeedback(`Skipped ${file.name}: only image or video files allowed.`)
          continue
        }

        const ext = file.name.split('.').pop() || 'bin'
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('post-media')
          .upload(path, file, { upsert: false })

        if (uploadError) {
          setFeedback(uploadError.message)
          continue
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('post-media').getPublicUrl(path)

        uploaded.push({
          media_type: isVideo ? 'video' : 'image',
          storage_path: path,
          public_url: publicUrl,
          name: file.name,
        })
      }

      onDone(uploaded)
    } finally {
      setBusy(false)
    }
  }

  function submitPost(intent: 'draft' | 'submit' | 'publish') {
    setFeedback(null)
    startTransition(async () => {
      try {
        const res = await createPostAction({
          title,
          excerpt,
          body,
          intent,
          media,
        })

        if (res.error) {
          setFeedback(res.error)
          return
        }

        setTitle('')
        setExcerpt('')
        setBody('')
        setMedia([])
        setFeedback(
          intent === 'publish' && isAdmin
            ? `Published! Shareable URL: /feed/${res.slug}`
            : intent === 'draft'
              ? 'Saved as draft.'
              : 'Submitted for reviewer approval.'
        )
        router.refresh()
      } catch (err) {
        setFeedback(
          err instanceof Error ? err.message : 'Unable to create post.'
        )
      }
    })
  }

  function handleReview(postId: string, decision: 'approve' | 'reject') {
    setFeedback(null)
    const note =
      decision === 'reject'
        ? (window.prompt('Optional feedback for the creator:') ?? '')
        : ''
    startTransition(async () => {
      try {
        const res = await reviewPostAction({
          postId,
          decision,
          reviewNote: note,
        })
        if (res.error) setFeedback(res.error)
        else {
          setFeedback(
            decision === 'approve'
              ? 'Post approved and published.'
              : 'Post rejected.'
          )
          router.refresh()
        }
      } catch (err) {
        setFeedback(
          err instanceof Error ? err.message : 'Unable to review post.'
        )
      }
    })
  }

  function handleDeletePost(postId: string) {
    setFeedback(null)
    startTransition(async () => {
      try {
        const res = await deletePostCascadeAction(postId)
        if (res.error) {
          setFeedback(res.error)
          return
        }
        setConfirmDeleteId(null)
        if (editingPostId === postId) setEditingPostId(null)
        setFeedback('Post and all related media, comments, and reactions deleted.')
        router.refresh()
      } catch (err) {
        setFeedback(
          err instanceof Error ? err.message : 'Unable to delete post.'
        )
      }
    })
  }

  return (
    <div className="space-y-10">
      {feedback ? (
        <div
          role="status"
          className="border border-[#A95633] bg-white px-4 py-3 font-body text-sm text-zinc-900"
        >
          {feedback}
        </div>
      ) : null}

      {canCreate ? (
        <section className="border border-zinc-200 bg-white p-5 sm:p-8">
          <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
            Create Feed Post
          </h2>
          <p className="mt-1 font-body text-xs text-zinc-600">
            {isAdmin
              ? 'Posts can include multiple images or videos and publish directly.'
              : 'Creator posts require reviewer approval before appearing on the public feed.'}
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="postTitle"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                Title
              </label>
              <input
                id="postTitle"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Post headline"
                className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="postExcerpt"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                Excerpt (optional)
              </label>
              <input
                id="postExcerpt"
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short summary for cards & link previews"
                className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="postBody"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                Article Body
              </label>
              <textarea
                id="postBody"
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your article or update..."
                className="mt-2 w-full border border-zinc-300 p-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="postMedia"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                Images & Videos (Required)
              </label>
              <input
                id="postMedia"
                type="file"
                accept="image/*,video/*"
                multiple
                disabled={uploading}
                onChange={(e) => {
                  const files = e.target.files
                  void uploadFiles(
                    files,
                    (items) => setMedia((prev) => [...prev, ...items]),
                    setUploading
                  )
                  e.target.value = ''
                }}
                className="mt-2 block w-full font-body text-xs text-zinc-700 file:mr-4 file:border file:border-zinc-950 file:bg-zinc-950 file:px-4 file:py-2 file:text-xs file:uppercase file:tracking-[0.14em] file:text-white"
              />
              {uploading ? (
                <p className="mt-2 font-body text-xs text-zinc-500">
                  Uploading media...
                </p>
              ) : null}

              {media.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {media.map((item, idx) => (
                    <div
                      key={item.storage_path}
                      className="overflow-hidden border border-zinc-200 bg-zinc-50"
                    >
                      {item.media_type === 'video' ? (
                        <video
                          src={item.public_url}
                          controls
                          preload="metadata"
                          className="h-auto w-full bg-black"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.public_url}
                          alt={item.name}
                          className="h-auto w-full"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2 px-3 py-2 font-body text-xs">
                        <span className="truncate text-zinc-600">
                          {item.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMedia((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="shrink-0 font-semibold text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={isPending || uploading}
                onClick={() => submitPost('draft')}
                className="h-11 border border-zinc-300 px-5 font-body text-xs uppercase tracking-[0.16em] text-zinc-800 hover:border-[#A95633]"
              >
                Save Draft
              </button>
              {isAdmin ? (
                <button
                  type="button"
                  disabled={isPending || uploading}
                  onClick={() => submitPost('publish')}
                  className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
                >
                  Publish Now
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPending || uploading}
                  onClick={() => submitPost('submit')}
                  className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
                >
                  Submit for Review
                </button>
              )}
            </div>
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
          {canReview ? 'Posts & Approval Queue' : 'Your Posts'}
        </h2>

        {posts.length === 0 ? (
          <p className="border border-zinc-200 bg-white p-6 font-body text-sm text-zinc-600">
            No posts yet.
          </p>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col gap-4 border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-body text-[11px] uppercase tracking-[0.14em] text-zinc-700">
                      {post.status.replace('_', ' ')}
                    </span>
                    <span className="font-body text-xs text-zinc-500">
                      by {post.author?.full_name || post.author?.email || 'Staff'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-2xl tracking-[0.04em] text-zinc-950">
                    {post.title}
                  </h3>
                  {post.review_note ? (
                    <p className="mt-1 font-body text-xs text-red-700">
                      Reviewer note: {post.review_note}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {post.status === 'published' ? (
                    <Link
                      href={`/feed/${post.slug}`}
                      className="inline-flex h-9 items-center border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em] hover:border-[#A95633]"
                    >
                      View Post
                    </Link>
                  ) : null}

                  {canReview && post.status === 'pending_review' ? (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReview(post.id, 'approve')}
                        className="h-9 border border-emerald-700 bg-emerald-700 px-3 font-body text-xs uppercase tracking-[0.14em] text-white"
                      >
                        Approve & Publish
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReview(post.id, 'reject')}
                        className="h-9 border border-red-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-red-700"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}

                  {isAdmin ||
                  (post.author_id === userId &&
                    post.status !== 'published') ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        setEditingPostId(post.id)
                        setEditTitle(post.title)
                        setEditExcerpt(post.excerpt ?? '')
                        setEditBody(post.body)
                        setEditStatus(post.status)
                        setEditExistingMedia(
                          [...(post.post_media ?? [])].sort(
                            (a, b) => a.sort_order - b.sort_order
                          )
                        )
                        setRemovedMediaIds([])
                        setEditAddedMedia([])
                      }}
                      className="h-9 border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em] hover:border-[#A95633]"
                    >
                      Edit
                    </button>
                  ) : null}

                  {isAdmin ? (
                    confirmDeleteId === post.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeletePost(post.id)}
                          className="h-9 border border-red-700 bg-red-700 px-3 font-body text-xs uppercase tracking-[0.14em] text-white"
                        >
                          {isPending ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-9 border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-zinc-700"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setConfirmDeleteId(post.id)}
                        className="h-9 border border-red-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            ))}

            {editingPostId ? (
              <div className="space-y-4 border-2 border-[#A95633] bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
                    Edit Post
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingPostId(null)}
                    className="font-body text-xs uppercase tracking-[0.14em] text-zinc-500 hover:text-zinc-950"
                  >
                    Cancel
                  </button>
                </div>

                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Title"
                  className="h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                />
                <input
                  type="text"
                  value={editExcerpt}
                  onChange={(e) => setEditExcerpt(e.target.value)}
                  placeholder="Excerpt"
                  className="h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                />
                <textarea
                  rows={5}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full border border-zinc-300 p-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                />

                {/* Existing & Newly Added Media */}
                <div className="space-y-3">
                  <p className="font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700">
                    Post Media
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {editExistingMedia
                      .filter((m) => !removedMediaIds.includes(m.id))
                      .map((m, visibleIdx, visibleArr) => (
                        <div
                          key={m.id}
                          className="overflow-hidden border border-zinc-200 bg-zinc-50"
                        >
                          {m.media_type === 'video' ? (
                            <video
                              src={m.public_url}
                              controls
                              preload="metadata"
                              className="h-auto w-full bg-black"
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={m.public_url}
                              alt={m.caption || editTitle}
                              className="h-auto w-full"
                            />
                          )}
                          <div className="space-y-2 p-3 font-body text-xs">
                            <input
                              type="text"
                              value={m.caption ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                setEditExistingMedia((prev) =>
                                  prev.map((item) =>
                                    item.id === m.id
                                      ? { ...item, caption: val }
                                      : item
                                  )
                                )
                              }}
                              placeholder="Caption (optional)"
                              className="h-9 w-full border border-zinc-300 bg-white px-2.5 text-xs focus:border-[#A95633] focus:outline-none"
                            />
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={visibleIdx === 0}
                                  onClick={() => {
                                    const prevId = visibleArr[visibleIdx - 1]?.id
                                    if (!prevId) return
                                    setEditExistingMedia((prev) => {
                                      const copy = [...prev]
                                      const a = copy.findIndex((x) => x.id === m.id)
                                      const b = copy.findIndex((x) => x.id === prevId)
                                      if (a !== -1 && b !== -1) {
                                        ;[copy[a], copy[b]] = [copy[b], copy[a]]
                                      }
                                      return copy
                                    })
                                  }}
                                  className="border border-zinc-300 bg-white px-2 py-0.5 text-[11px] disabled:opacity-40"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={visibleIdx === visibleArr.length - 1}
                                  onClick={() => {
                                    const nextId = visibleArr[visibleIdx + 1]?.id
                                    if (!nextId) return
                                    setEditExistingMedia((prev) => {
                                      const copy = [...prev]
                                      const a = copy.findIndex((x) => x.id === m.id)
                                      const b = copy.findIndex((x) => x.id === nextId)
                                      if (a !== -1 && b !== -1) {
                                        ;[copy[a], copy[b]] = [copy[b], copy[a]]
                                      }
                                      return copy
                                    })
                                  }}
                                  className="border border-zinc-300 bg-white px-2 py-0.5 text-[11px] disabled:opacity-40"
                                >
                                  ↓
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setRemovedMediaIds((prev) => [...prev, m.id])
                                }
                                className="font-semibold text-red-700 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                    {editAddedMedia.map((m, idx) => (
                      <div
                        key={m.storage_path}
                        className="overflow-hidden border border-[#A95633]/40 bg-zinc-50"
                      >
                        {m.media_type === 'video' ? (
                          <video
                            src={m.public_url}
                            controls
                            preload="metadata"
                            className="h-auto w-full bg-black"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={m.public_url}
                            alt={m.name}
                            className="h-auto w-full"
                          />
                        )}
                        <div className="flex items-center justify-between px-3 py-2 font-body text-xs">
                          <span className="truncate text-zinc-600">
                            New: {m.name}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditAddedMedia((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="shrink-0 font-semibold text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label
                      htmlFor="editPostMedia"
                      className="block font-body text-xs uppercase tracking-[0.14em] text-zinc-600"
                    >
                      Add Images or Videos
                    </label>
                    <input
                      id="editPostMedia"
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      disabled={editUploading}
                      onChange={(e) => {
                        const files = e.target.files
                        void uploadFiles(
                          files,
                          (items) =>
                            setEditAddedMedia((prev) => [...prev, ...items]),
                          setEditUploading
                        )
                        e.target.value = ''
                      }}
                      className="mt-2 block w-full font-body text-xs text-zinc-700 file:mr-4 file:border file:border-zinc-950 file:bg-zinc-950 file:px-4 file:py-2 file:text-xs file:uppercase file:tracking-[0.14em] file:text-white"
                    />
                    {editUploading ? (
                      <p className="mt-1 font-body text-xs text-zinc-500">
                        Uploading media...
                      </p>
                    ) : null}
                  </div>
                </div>

                {isAdmin ? (
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as PostStatus)
                    }
                    className="h-10 border border-zinc-300 bg-white px-3 font-body text-xs uppercase tracking-[0.14em]"
                  >
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="published">Published</option>
                    <option value="rejected">Rejected</option>
                  </select>
                ) : null}

                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={isPending || editUploading}
                    onClick={() => {
                      setFeedback(null)
                      startTransition(async () => {
                        try {
                          const mediaUpdates = editExistingMedia
                            .filter((m) => !removedMediaIds.includes(m.id))
                            .map((m, idx) => ({
                              id: m.id,
                              caption: m.caption ?? '',
                              sort_order: idx,
                            }))
                          const res = await updatePostAction({
                            postId: editingPostId,
                            title: editTitle,
                            excerpt: editExcerpt,
                            body: editBody,
                            status: isAdmin ? editStatus : undefined,
                            removedMediaIds,
                            addedMedia: editAddedMedia,
                            mediaUpdates,
                          })
                          if (res.error) setFeedback(res.error)
                          else {
                            setEditingPostId(null)
                            setFeedback('Post updated.')
                            router.refresh()
                          }
                        } catch (err) {
                          setFeedback(
                            err instanceof Error
                              ? err.message
                              : 'Unable to update post.'
                          )
                        }
                      })
                    }}
                    className="h-10 border border-zinc-950 bg-zinc-950 px-5 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  )
}
