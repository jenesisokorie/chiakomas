'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, type ReactNode } from 'react'

interface LoopNavigatorProps {
  prevHref: string
  prevLabel: string
  nextHref: string
  nextLabel: string
  children: ReactNode
}

export function LoopNavigator({
  prevHref,
  prevLabel,
  nextHref,
  nextLabel,
  children,
}: LoopNavigatorProps): React.JSX.Element {
  const router = useRouter()
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  function handleTouchStart(e: React.TouchEvent) {
    const target = e.target as HTMLElement | null
    if (
      target &&
      ['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO'].includes(target.tagName)
    ) {
      touchStart.current = null
      return
    }
    const touch = e.touches[0]
    if (!touch) return
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!touchStart.current) return
    const touch = e.changedTouches[0]
    if (!touch) return

    const dx = touch.clientX - touchStart.current.x
    const dy = touch.clientY - touchStart.current.y
    touchStart.current = null

    if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) {
        router.push(nextHref)
      } else {
        router.push(prevHref)
      }
    }
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative"
    >
      {/* Desktop Left / Right Loop Buttons */}
      <Link
        href={prevHref}
        aria-label={`Previous: ${prevLabel}`}
        title={`Previous: ${prevLabel}`}
        className="fixed top-1/2 left-4 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/95 font-body text-xl text-zinc-900 shadow-md backdrop-blur-sm transition-colors hover:border-[#A95633] hover:bg-[#A95633] hover:text-white xl:flex"
      >
        ←
      </Link>

      <Link
        href={nextHref}
        aria-label={`Next: ${nextLabel}`}
        title={`Next: ${nextLabel}`}
        className="fixed top-1/2 right-4 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/95 font-body text-xl text-zinc-900 shadow-md backdrop-blur-sm transition-colors hover:border-[#A95633] hover:bg-[#A95633] hover:text-white xl:flex"
      >
        →
      </Link>

      {children}

      {/* Inline Prev / Next Bar (for tablets, laptops, and mobile hint) */}
      <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
        <div className="flex items-center justify-between gap-4 border-t border-zinc-300 pt-6 font-body text-xs uppercase tracking-[0.16em]">
          <Link
            href={prevHref}
            className="inline-flex min-w-0 max-w-[45%] items-center gap-2 border border-zinc-300 bg-white px-4 py-2.5 text-zinc-800 transition-colors hover:border-[#A95633] hover:text-[#A95633]"
          >
            <span>←</span>
            <span className="truncate">{prevLabel}</span>
          </Link>

          <Link
            href={nextHref}
            className="inline-flex min-w-0 max-w-[45%] items-center gap-2 border border-zinc-300 bg-white px-4 py-2.5 text-zinc-800 transition-colors hover:border-[#A95633] hover:text-[#A95633]"
          >
            <span className="truncate">{nextLabel}</span>
            <span>→</span>
          </Link>
        </div>
        <p className="mt-3 text-center font-body text-[11px] text-zinc-500 md:hidden">
          Swipe left or right to browse
        </p>
      </div>
    </div>
  )
}
