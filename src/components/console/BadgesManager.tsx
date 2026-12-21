'use client'

import {
  awardBadgeToUserAction,
  createBadgeAction,
} from '@/app/console/badges/actions'
import { BadgeIconList, type BadgeInfo } from '@/components/badges/BadgeIconList'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

interface MemberOption {
  id: string
  full_name: string | null
  email: string
}

interface BadgesManagerProps {
  badges: Array<BadgeInfo & { id: string; slug: string }>
  members: MemberOption[]
}

const ICON_OPTIONS = [
  { value: 'award', label: 'Award Medal' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'star', label: 'Star' },
  { value: 'flame', label: 'Flame' },
  { value: 'message-square', label: 'Message' },
  { value: 'headphones', label: 'Headphones' },
]

export function BadgesManager({
  badges,
  members,
}: BadgesManagerProps): React.JSX.Element {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('award')
  const [selectedUserId, setSelectedUserId] = useState(members[0]?.id ?? '')
  const [selectedBadgeId, setSelectedBadgeId] = useState(badges[0]?.id ?? '')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await createBadgeAction({ name, description, icon })
      if (res.error) setFeedback(res.error)
      else {
        setName('')
        setDescription('')
        setFeedback('New achievement badge created.')
        router.refresh()
      }
    })
  }

  function handleAward(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await awardBadgeToUserAction({
        userId: selectedUserId,
        badgeId: selectedBadgeId,
      })
      if (res.error) setFeedback(res.error)
      else setFeedback('Badge awarded to member.')
    })
  }

  return (
    <div className="space-y-8">
      {feedback ? (
        <div className="border border-[#A95633] bg-white px-4 py-3 font-body text-sm text-zinc-900">
          {feedback}
        </div>
      ) : null}

      <section className="border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
          Existing Badges ({badges.length})
        </h2>
        <p className="mt-1 mb-4 font-body text-xs text-zinc-500">
          Click any badge icon to preview its details modal.
        </p>
        <BadgeIconList badges={badges} size="md" />
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="space-y-4 border border-zinc-200 bg-white p-5 sm:p-6"
        >
          <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
            Create New Badge
          </h2>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Badge name (e.g. Early Patron)"
            className="h-11 w-full border border-zinc-300 px-3 font-body text-sm"
          />
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="How members earn this badge..."
            className="w-full border border-zinc-300 p-3 font-body text-sm"
          />
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm"
          >
            {ICON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Icon: {opt.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={isPending}
            className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
          >
            Create Badge
          </button>
        </form>

        <form
          onSubmit={handleAward}
          className="space-y-4 border border-zinc-200 bg-white p-5 sm:p-6"
        >
          <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
            Award Badge to Member
          </h2>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name || m.email} ({m.email})
              </option>
            ))}
          </select>
          <select
            value={selectedBadgeId}
            onChange={(e) => setSelectedBadgeId(e.target.value)}
            className="h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm"
          >
            {badges.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={isPending}
            className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
          >
            Grant Badge
          </button>
        </form>
      </div>
    </div>
  )
}
