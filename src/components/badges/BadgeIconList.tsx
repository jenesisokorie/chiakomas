'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'

export interface BadgeInfo {
  id?: string
  slug?: string
  name: string
  description: string
  icon: string
  awardedAt?: string
}

function BadgeGlyph({
  icon,
  className = 'h-4 w-4',
}: {
  icon: string
  className?: string
}): React.JSX.Element {
  switch (icon) {
    case 'sparkles':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
        </svg>
      )
    case 'message-square':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
        </svg>
      )
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M12 2c.5 4-2.5 6.5-2.5 10a2.5 2.5 0 0 0 5 0c0-1.5-.5-2.5-1.5-3.5 2.5 1 4.5 3.5 4.5 6.5a5.5 5.5 0 1 1-11 0c0-3.5 2.5-6.5 5.5-13z" />
        </svg>
      )
    case 'headphones':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      )
  }
}

interface BadgeIconListProps {
  badges: BadgeInfo[]
  size?: 'sm' | 'md'
}

export function BadgeIconList({
  badges,
  size = 'sm',
}: BadgeIconListProps): React.JSX.Element | null {
  const [selected, setSelected] = useState<BadgeInfo | null>(null)

  if (badges.length === 0) return null

  const btnSize = size === 'md' ? 'h-10 w-10' : 'h-7 w-7'
  const iconSize = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5'

  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {badges.map((badge, idx) => (
          <button
            key={badge.id || badge.slug || `${badge.name}-${idx}`}
            type="button"
            onClick={() => setSelected(badge)}
            title={badge.name}
            aria-label={`View badge: ${badge.name}`}
            className={`inline-flex ${btnSize} items-center justify-center rounded-full border border-[#A95633]/40 bg-white text-[#A95633] transition-colors hover:border-[#A95633] hover:bg-[#A95633] hover:text-white`}
          >
            <BadgeGlyph icon={badge.icon} className={iconSize} />
          </button>
        ))}
      </span>

      <Dialog.Root
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 border border-zinc-200 bg-white p-6 shadow-2xl">
            {selected ? (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#A95633]/40 bg-zinc-50 text-[#A95633]">
                  <BadgeGlyph icon={selected.icon} className="h-7 w-7" />
                </div>

                <div>
                  <p className="font-body text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A95633]">
                    Participation Badge
                  </p>
                  <Dialog.Title className="mt-1 font-heading text-3xl tracking-[0.05em] text-zinc-950">
                    {selected.name}
                  </Dialog.Title>
                </div>

                <Dialog.Description className="font-body text-sm leading-6 text-zinc-700">
                  {selected.description}
                </Dialog.Description>

                {selected.awardedAt ? (
                  <p className="font-body text-xs text-zinc-500">
                    Earned {new Date(selected.awardedAt).toLocaleDateString()}
                  </p>
                ) : null}

                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="h-10 w-full border border-zinc-950 bg-zinc-950 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
                  >
                    Close
                  </button>
                </Dialog.Close>
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
