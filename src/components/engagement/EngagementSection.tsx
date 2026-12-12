'use client'

import {
  deleteOwnCommentAction,
  deleteOwnReviewAction,
  postCommentAction,
  submitReviewAction,
  toggleReactionAction,
  updateCommentAction,
} from '@/app/(site)/feed/actions'
import { AuthPromptDialog } from '@/components/auth/AuthPromptDialog'
import type {
  PublicComment,
  PublicReview,
  ReactionSummary,
} from '@/lib/engagement'
import { useState, useTransition } from 'react'

interface EngagementSectionProps {
  targetType: 'post' | 'book' | 'chapter'
  targetId: string
  revalidateTarget: string
  sharePath: string
  isAuthenticated: boolean
  currentUserId: string | null
  reactions: ReactionSummary
  comments: PublicComment[]
  reviews?: PublicReview[]
  enableReviews?: boolean
}

const REACTION_LABELS: Array<{
  type: 'like' | 'love' | 'insightful'
  label: string
}> = [
  { type: 'like', label: 'Like' },
  { type: 'love', label: 'Love' },
  { type: 'insightful', label: 'Insightful' },
]

export function EngagementSection({
  targetType,
  targetId,
  revalidateTarget,
  sharePath,
  isAuthenticated,
  currentUserId,
  reactions,
  comments,
  reviews = [],
  enableReviews = false,
}: EngagementSectionProps): React.JSX.Element {
  const [authOpen, setAuthOpen] = useState(false)
  const [authActionLabel, setAuthActionLabel] = useState('participate')
  const [commentBody, setCommentBody] = useState('')
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')
  const [rating, setRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewBody, setReviewBody] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [copiedCommentId, setCopiedCommentId] = useState<string | null>(null)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentBody, setEditingCommentBody] = useState('')
  const [isPending, startTransition] = useTransition()

  function requireAuth(label: string): boolean {
    if (isAuthenticated) return true
    setAuthActionLabel(label)
    setAuthOpen(true)
    return false
  }

  function handleReaction(type: 'like' | 'love' | 'insightful') {
    if (!requireAuth('react to this')) return
    setFeedback(null)
    startTransition(async () => {
      const res = await toggleReactionAction({
        targetType,
        targetId,
        reactionType: type,
        revalidateTarget,
      })
      if (res.error) setFeedback(res.error)
    })
  }

  function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!requireAuth('post a comment')) return
    setFeedback(null)
    startTransition(async () => {
      const res = await postCommentAction({
        targetType,
        targetId,
        body: commentBody,
        revalidateTarget,
      })
      if (res.error) setFeedback(res.error)
      else setCommentBody('')
    })
  }

  function handleReplySubmit(e: React.FormEvent, parentId: string) {
    e.preventDefault()
    if (!requireAuth('reply to a comment')) return
    setFeedback(null)
    startTransition(async () => {
      const res = await postCommentAction({
        targetType,
        targetId,
        parentId,
        body: replyBody,
        revalidateTarget,
      })
      if (res.error) setFeedback(res.error)
      else {
        setReplyBody('')
        setReplyToId(null)
      }
    })
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!requireAuth('leave a star rating and review')) return
    setFeedback(null)
    startTransition(async () => {
      const res = await submitReviewAction({
        targetType: targetType === 'chapter' ? 'audiobook' : targetType,
        targetId,
        rating,
        title: reviewTitle,
        body: reviewBody,
        revalidateTarget,
      })
      if (res.error) setFeedback(res.error)
      else {
        setReviewTitle('')
        setReviewBody('')
        setFeedback('Thank you! Your review has been published.')
      }
    })
  }

  async function copyCommentLink(commentId: string) {
    const url = new URL(
      `${sharePath}#comment-${commentId}`,
      window.location.origin
    ).toString()
    await navigator.clipboard.writeText(url)
    setCopiedCommentId(commentId)
    setTimeout(() => setCopiedCommentId(null), 2000)
  }

  const rootComments = comments.filter((c) => !c.parent_id)
  const repliesByParent = new Map<string, PublicComment[]>()
  for (const c of comments) {
    if (c.parent_id) {
      const arr = repliesByParent.get(c.parent_id) ?? []
      arr.push(c)
      repliesByParent.set(c.parent_id, arr)
    }
  }

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(
          1
        )
      : null

  return (
    <section className="space-y-10 border-t border-zinc-200 pt-10">
      <AuthPromptDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        actionLabel={authActionLabel}
      />

      {feedback ? (
        <div className="border border-[#A95633] bg-white px-4 py-3 font-body text-sm text-zinc-900">
          {feedback}
        </div>
      ) : null}

      {/* Reactions Bar */}
      <div className="flex flex-wrap items-center gap-3">
        {REACTION_LABELS.map((item) => {
          const active = reactions.userReactions.includes(item.type)
          return (
            <button
              key={item.type}
              type="button"
              disabled={isPending}
              onClick={() => handleReaction(item.type)}
              className={`inline-flex h-10 items-center gap-2 border px-4 font-body text-xs uppercase tracking-[0.15em] transition-colors ${
                active
                  ? 'border-[#A95633] bg-[#A95633] text-white'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:border-[#A95633] hover:text-[#A95633]'
              }`}
            >
              <span>{item.label}</span>
              <span className="font-semibold">{reactions[item.type]}</span>
            </button>
          )
        })}
      </div>

      {/* Star Ratings & Reviews */}
      {enableReviews ? (
        <div className="space-y-6 border border-zinc-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-3xl tracking-[0.05em] text-zinc-950">
              Reader Reviews
            </h2>
            {avgRating ? (
              <p className="font-body text-sm text-zinc-700">
                <strong>{avgRating} / 5</strong> ({reviews.length}{' '}
                {reviews.length === 1 ? 'review' : 'reviews'})
              </p>
            ) : (
              <p className="font-body text-sm text-zinc-500">No reviews yet</p>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="space-y-4 border-t border-zinc-200 pt-5">
            <div className="flex items-center gap-2">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.16em] text-zinc-700">
                Your Rating:
              </span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    if (requireAuth('rate this')) setRating(star)
                  }}
                  aria-label={`${star} stars`}
                  className={`text-2xl leading-none ${
                    star <= rating ? 'text-[#A95633]' : 'text-zinc-300'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>

            <input
              type="text"
              value={reviewTitle}
              onFocus={() => {
                if (!isAuthenticated) requireAuth('write a review')
              }}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline (optional)"
              className="h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
            <textarea
              rows={3}
              value={reviewBody}
              onFocus={() => {
                if (!isAuthenticated) requireAuth('write a review')
              }}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Share your thoughts..."
              className="w-full border border-zinc-300 p-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isPending}
              className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
            >
              Submit Review
            </button>
          </form>

          {reviews.length > 0 ? (
            <div className="space-y-4 border-t border-zinc-200 pt-5">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-zinc-200 bg-zinc-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-body text-sm font-semibold text-zinc-950">
                        {rev.authorName}
                      </span>
                      {rev.authorBadges.slice(0, 2).map((b) => (
                        <span
                          key={b}
                          className="border border-[#A95633]/40 bg-white px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] text-[#A95633]"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <span className="font-body text-sm text-[#A95633]">
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </span>
                  </div>
                  {rev.title ? (
                    <h3 className="mt-2 font-body text-sm font-semibold text-zinc-950">
                      {rev.title}
                    </h3>
                  ) : null}
                  {rev.body ? (
                    <p className="mt-1 font-body text-sm leading-6 text-zinc-700">
                      {rev.body}
                    </p>
                  ) : null}
                  {currentUserId && rev.userId === currentUserId ? (
                    <div className="mt-3 flex gap-3 font-body text-xs">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          if (
                            !window.confirm('Delete your review?')
                          ) {
                            return
                          }
                          startTransition(async () => {
                            const res = await deleteOwnReviewAction({
                              reviewId: rev.id,
                              revalidateTarget,
                            })
                            if (res.error) setFeedback(res.error)
                          })
                        }}
                        className="uppercase tracking-[0.14em] text-red-700 hover:underline"
                      >
                        Delete Review
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Comments & Nested Replies */}
      <div className="space-y-6 border border-zinc-200 bg-white p-6 sm:p-8">
        <h2 className="font-heading text-3xl tracking-[0.05em] text-zinc-950">
          Discussion ({comments.length})
        </h2>

        <form onSubmit={handleCommentSubmit} className="space-y-3">
          <textarea
            rows={3}
            value={commentBody}
            onFocus={() => {
              if (!isAuthenticated) requireAuth('join the discussion')
            }}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Share a reflection or comment..."
            className="w-full border border-zinc-300 p-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isPending}
            className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
          >
            Post Comment
          </button>
        </form>

        {rootComments.length === 0 ? (
          <p className="font-body text-sm text-zinc-500">
            Be the first to start the conversation.
          </p>
        ) : (
          <div className="space-y-5 border-t border-zinc-200 pt-5">
            {rootComments.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? []
              return (
                <div
                  key={comment.id}
                  id={`comment-${comment.id}`}
                  className="scroll-mt-28 border border-zinc-200 bg-zinc-50 p-4 target:border-[#A95633] target:ring-2 target:ring-[#A95633]/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-body text-sm font-semibold text-zinc-950">
                        {comment.authorName}
                      </span>
                      {comment.authorBadges.slice(0, 2).map((b) => (
                        <span
                          key={b}
                          className="border border-[#A95633]/40 bg-white px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] text-[#A95633]"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <span className="font-body text-xs text-zinc-500">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {editingCommentId === comment.id ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        rows={2}
                        value={editingCommentBody}
                        onChange={(e) => setEditingCommentBody(e.target.value)}
                        className="w-full border border-zinc-300 bg-white p-2.5 font-body text-sm focus:border-[#A95633] focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setFeedback(null)
                            startTransition(async () => {
                              const res = await updateCommentAction({
                                commentId: comment.id,
                                body: editingCommentBody,
                                revalidateTarget,
                              })
                              if (res.error) setFeedback(res.error)
                              else setEditingCommentId(null)
                            })
                          }}
                          className="h-8 border border-zinc-950 bg-zinc-950 px-3 font-body text-xs uppercase tracking-[0.14em] text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCommentId(null)}
                          className="h-8 border border-zinc-300 bg-white px-3 font-body text-xs uppercase tracking-[0.14em] text-zinc-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 font-body text-sm leading-6 text-zinc-800 whitespace-pre-line">
                      {comment.body}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-4 font-body text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        if (!requireAuth('reply to this comment')) return
                        setReplyToId(
                          replyToId === comment.id ? null : comment.id
                        )
                      }}
                      className="uppercase tracking-[0.14em] text-zinc-700 hover:text-[#A95633]"
                    >
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => copyCommentLink(comment.id)}
                      className="uppercase tracking-[0.14em] text-zinc-500 hover:text-[#A95633]"
                    >
                      {copiedCommentId === comment.id
                        ? 'Link Copied'
                        : 'Copy Link'}
                    </button>
                    {currentUserId && comment.userId === currentUserId ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(comment.id)
                            setEditingCommentBody(comment.body)
                          }}
                          className="uppercase tracking-[0.14em] text-zinc-700 hover:text-[#A95633]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            if (
                              !window.confirm(
                                'Delete this comment and any replies to it?'
                              )
                            ) {
                              return
                            }
                            startTransition(async () => {
                              const res = await deleteOwnCommentAction({
                                commentId: comment.id,
                                revalidateTarget,
                              })
                              if (res.error) setFeedback(res.error)
                            })
                          }}
                          className="uppercase tracking-[0.14em] text-red-700 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>

                  {replyToId === comment.id ? (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, comment.id)}
                      className="mt-4 space-y-2 border-l-2 border-[#A95633] pl-4"
                    >
                      <textarea
                        rows={2}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder={`Reply to ${comment.authorName}...`}
                        className="w-full border border-zinc-300 bg-white p-2.5 font-body text-sm focus:border-[#A95633] focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={isPending}
                          className="h-9 border border-zinc-950 bg-zinc-950 px-4 font-body text-xs uppercase tracking-[0.14em] text-white"
                        >
                          Send Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyToId(null)}
                          className="h-9 border border-zinc-300 bg-white px-4 font-body text-xs uppercase tracking-[0.14em] text-zinc-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {replies.length > 0 ? (
                    <div className="mt-4 space-y-3 border-l-2 border-zinc-300 pl-4">
                      {replies.map((reply) => (
                        <div
                          key={reply.id}
                          id={`comment-${reply.id}`}
                          className="scroll-mt-28 bg-white p-3 target:ring-2 target:ring-[#A95633]/30"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-body text-xs font-semibold text-zinc-950">
                              {reply.authorName}
                            </span>
                            <span className="font-body text-[11px] text-zinc-500">
                              {new Date(reply.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          {editingCommentId === reply.id ? (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={2}
                                value={editingCommentBody}
                                onChange={(e) =>
                                  setEditingCommentBody(e.target.value)
                                }
                                className="w-full border border-zinc-300 bg-white p-2 font-body text-sm focus:border-[#A95633] focus:outline-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => {
                                    setFeedback(null)
                                    startTransition(async () => {
                                      const res = await updateCommentAction({
                                        commentId: reply.id,
                                        body: editingCommentBody,
                                        revalidateTarget,
                                      })
                                      if (res.error) setFeedback(res.error)
                                      else setEditingCommentId(null)
                                    })
                                  }}
                                  className="h-8 border border-zinc-950 bg-zinc-950 px-3 font-body text-xs uppercase tracking-[0.14em] text-white"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCommentId(null)}
                                  className="h-8 border border-zinc-300 bg-white px-3 font-body text-xs uppercase tracking-[0.14em] text-zinc-700"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 font-body text-sm leading-6 text-zinc-800 whitespace-pre-line">
                              {reply.body}
                            </p>
                          )}
                          {currentUserId && reply.userId === currentUserId ? (
                            <div className="mt-2 flex gap-3 font-body text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(reply.id)
                                  setEditingCommentBody(reply.body)
                                }}
                                className="uppercase tracking-[0.14em] text-zinc-700 hover:text-[#A95633]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  if (!window.confirm('Delete this reply?')) {
                                    return
                                  }
                                  startTransition(async () => {
                                    const res = await deleteOwnCommentAction({
                                      commentId: reply.id,
                                      revalidateTarget,
                                    })
                                    if (res.error) setFeedback(res.error)
                                  })
                                }}
                                className="uppercase tracking-[0.14em] text-red-700 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
