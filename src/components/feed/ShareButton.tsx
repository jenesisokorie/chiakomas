'use client'

import { useState } from 'react'

interface ShareButtonProps {
  path: string
  title: string
  imageUrl?: string
  compact?: boolean
}

export function ShareButton({
  path,
  title,
  imageUrl,
  compact = false,
}: ShareButtonProps): React.JSX.Element {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url =
      typeof window !== 'undefined'
        ? new URL(path, window.location.origin).toString()
        : path

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        if (imageUrl && navigator.canShare) {
          try {
            const resolvedImg = new URL(
              imageUrl,
              window.location.origin
            ).toString()
            const res = await fetch(resolvedImg)
            if (res.ok) {
              const blob = await res.blob()
              const ext = blob.type.split('/')[1] || 'jpg'
              const file = new File([blob], `chiakomas-share.${ext}`, {
                type: blob.type || 'image/jpeg',
              })
              if (navigator.canShare({ files: [file], title, url })) {
                await navigator.share({ title, url, files: [file] })
                return
              }
            }
          } catch {
            // Fall back to sharing title + url without file attachment
          }
        }

        await navigator.share({ title, url })
        return
      } catch {
        // User cancelled or share unsupported; fall back to clipboard copy
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center border border-zinc-300 bg-white font-body uppercase tracking-[0.15em] text-zinc-800 transition-colors hover:border-[#A95633] hover:text-[#A95633] ${
        compact ? 'h-8 px-3 text-[11px]' : 'h-10 px-4 text-xs'
      }`}
    >
      {copied ? 'Link Copied' : 'Share / Copy Link'}
    </button>
  )
}
