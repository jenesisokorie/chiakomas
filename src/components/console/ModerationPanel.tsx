'use client'

import {
  addBlockedWordAction,
  deleteCommentAction,
  deleteReviewAction,
  removeBlockedWordAction,
} from '@/app/console/moderation/actions'
import { useState, useTransition } from 'react'

interface BlockedWord {
  id: string
  word: string
}

interface CommentItem {
  id: string
  body: string
  status: string
  target_type: string
  created_at: string
  author?: { full_name: string | null; email: string } | null
}

interface ReviewItem {
  id: string
  rating: number
  title: string | null
  body: string | null
  created_at: string
  author?: { full_name: string | null; email: string } | null
}

interface ModerationPanelProps {
  blockedWords: BlockedWord[]
  comments: CommentItem[]
  reviews: ReviewItem[]
}

export function ModerationPanel({
  blockedWords,
  comments,
  reviews,
}: ModerationPanelProps): React.JSX.Element {
  const [word, setWord] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleAddWord(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await addBlockedWordAction(word)
      if (res.error) setFeedback(res.error)
      else {
        setWord('')
        setFeedback('Blocked word added to auto-filter.')
      }
    })
  }

  return (
    <div className="space-y-8">
      {feedback ? (
        <p className="border border-[#A95633] bg-white px-4 py-3 font-body text-sm text-zinc-900">
          {feedback}
        </p>
      ) : null}

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Auto-Filter Blocked Words
        </h2>
        <p className="mt-1 font-body text-xs text-zinc-600">
          Comments or reviews containing these words are automatically blocked
          on submission.
        </p>

        <form
          onSubmit={handleAddWord}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Add word or phrase..."
            className="h-11 flex-1 border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isPending}
            className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
          >
            Add Word
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {blockedWords.map((bw) => (
            <span
              key={bw.id}
              className="inline-flex items-center gap-2 border border-zinc-300 bg-zinc-50 px-3 py-1 font-body text-xs"
            >
              {bw.word}
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await removeBlockedWordAction(bw.id)
                  })
                }
                aria-label={`Remove ${bw.word}`}
                className="text-red-700 hover:underline"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </section>

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Recent Comments ({comments.length})
        </h2>
        {comments.length === 0 ? (
          <p className="mt-2 font-body text-sm text-zinc-600">
            No comments yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {comments.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 border border-zinc-200 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-body text-xs text-zinc-500">
                    {c.author?.full_name || c.author?.email || 'Member'} ·{' '}
                    {c.target_type} · {c.status}
                  </p>
                  <p className="mt-1 font-body text-sm text-zinc-900">
                    {c.body}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteCommentAction(c.id)
                    })
                  }
                  className="shrink-0 border border-red-300 px-3 py-1.5 font-body text-xs uppercase tracking-[0.12em] text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Recent Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-2 font-body text-sm text-zinc-600">
            No reviews yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-3 border border-zinc-200 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-body text-xs text-zinc-500">
                    {r.author?.full_name || r.author?.email || 'Member'} ·{' '}
                    {r.rating}/5 stars
                  </p>
                  {r.title ? (
                    <p className="mt-1 font-body text-sm font-semibold text-zinc-950">
                      {r.title}
                    </p>
                  ) : null}
                  {r.body ? (
                    <p className="mt-1 font-body text-sm text-zinc-800">
                      {r.body}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteReviewAction(r.id)
                    })
                  }
                  className="shrink-0 border border-red-300 px-3 py-1.5 font-body text-xs uppercase tracking-[0.12em] text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
