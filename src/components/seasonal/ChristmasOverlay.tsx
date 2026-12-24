'use client'

import Link from 'next/link'
import { useState } from 'react'

const SNOWFLAKES = [
  { left: '6%', delay: '0s', duration: '11s', size: 'text-xs' },
  { left: '15%', delay: '2.5s', duration: '14s', size: 'text-sm' },
  { left: '24%', delay: '1s', duration: '12s', size: 'text-xs' },
  { left: '34%', delay: '4s', duration: '15s', size: 'text-base' },
  { left: '45%', delay: '0.8s', duration: '13s', size: 'text-xs' },
  { left: '56%', delay: '3.2s', duration: '11s', size: 'text-sm' },
  { left: '66%', delay: '1.7s', duration: '14s', size: 'text-xs' },
  { left: '76%', delay: '5s', duration: '12s', size: 'text-base' },
  { left: '86%', delay: '2.2s', duration: '13s', size: 'text-xs' },
  { left: '94%', delay: '0.4s', duration: '15s', size: 'text-sm' },
]

export function ChristmasOverlay(): React.JSX.Element {
  const [dismissed, setDismissed] = useState(false)

  return (
    <>
      {/* Gentle falling snow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      >
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            style={{
              left: flake.left,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
            className={`christmas-snowflake absolute -top-6 select-none text-amber-200/70 drop-shadow-[0_0_4px_rgba(255,255,255,0.65)] ${flake.size}`}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Dismissible Seasonal Greeting */}
      {!dismissed ? (
        <aside
          aria-label="Seasonal Christmas greeting"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 border border-[#D4A373]/50 bg-[#14281D]/95 px-4 py-3 text-zinc-100 shadow-xl backdrop-blur-sm sm:right-6 sm:bottom-6 sm:left-auto"
        >
          <div className="min-w-0 font-body text-xs leading-5 sm:text-sm">
            <p className="font-semibold tracking-[0.08em] text-[#E9C46A] uppercase">
              ✦ Merry Christmas &amp; Season&apos;s Greetings
            </p>
            <p className="mt-0.5 text-zinc-200">
              Wishing you peace, purpose, and joy.{' '}
              <Link
                href="/book"
                className="underline decoration-[#D4A373] underline-offset-4 hover:text-[#E9C46A]"
              >
                Gift Muted Masculinity →
              </Link>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss seasonal greeting"
            className="flex h-8 w-8 shrink-0 items-center justify-center text-lg text-zinc-300 hover:text-white"
          >
            ×
          </button>
        </aside>
      ) : null}
    </>
  )
}
