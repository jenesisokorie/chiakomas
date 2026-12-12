'use client'

import { joinAudiobookWaitlistAction } from '@/app/(site)/audiobook/actions'
import { useState, useTransition } from 'react'

export function WaitlistForm({
  defaultEmail = '',
}: {
  defaultEmail?: string
}): React.JSX.Element {
  const [email, setEmail] = useState(defaultEmail)
  const [status, setStatus] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus(null)
    startTransition(async () => {
      const res = await joinAudiobookWaitlistAction(email)
      if (res.error) {
        setStatus({ type: 'err', text: res.error })
      } else {
        setStatus({
          type: 'ok',
          text: "You're on the waitlist! We will notify you as soon as Chapter 1 drops.",
        })
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email for early access"
          className="h-12 flex-1 border border-zinc-300 bg-white px-4 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isPending}
          className="h-12 border border-zinc-950 bg-zinc-950 px-7 font-body text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
        >
          {isPending ? 'Joining...' : 'Notify Me'}
        </button>
      </div>
      {status ? (
        <p
          className={`font-body text-sm ${
            status.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
          }`}
        >
          {status.text}
        </p>
      ) : null}
    </form>
  )
}
