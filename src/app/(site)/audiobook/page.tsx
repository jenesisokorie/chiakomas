import { WaitlistForm } from '@/components/audiobook/WaitlistForm'
import { Container } from '@/components/layout/Container'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Muted Masculinity Audiobook',
  description:
    'Exclusive chapter-by-chapter audiobook edition of Muted Masculinity by Chi Akomas. Currently in production.',
}

export default async function AudiobookPage(): Promise<React.JSX.Element> {
  let userEmail = ''
  let chapters: Array<{
    id: string
    chapter_number: number
    title: string
    description: string | null
    coin_cost: number
    is_free_preview: boolean
    status: string
  }> = []

  try {
    const supabase = await createClient()
    const [
      {
        data: { user },
      },
      { data: chapterRows },
    ] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from('audiobook_chapters')
        .select(
          'id, chapter_number, title, description, coin_cost, is_free_preview, status'
        )
        .order('chapter_number', { ascending: true }),
    ])

    userEmail = user?.email ?? ''
    chapters = chapterRows ?? []
  } catch {
    chapters = []
  }

  return (
    <main
      id="main-content"
      className="min-h-screen bg-zinc-100 pt-28 pb-24 text-zinc-950"
    >
      <Container>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex justify-center lg:justify-start">
            <Image
              src="/images/muted-masculinity-cover.jpg"
              alt="Muted Masculinity Audiobook Cover"
              width={459}
              height={616}
              priority
              className="h-auto w-[260px] shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:w-[320px]"
            />
          </div>

          <div className="space-y-6">
            <div className="inline-block border border-[#A95633] bg-white px-3 py-1 font-body text-xs font-semibold uppercase tracking-[0.22em] text-[#A95633]">
              In Production · Platform Exclusive
            </div>

            <h1 className="font-heading text-5xl leading-none tracking-[0.04em] text-zinc-950 sm:text-6xl">
              Muted Masculinity — The Audiobook
            </h1>

            <p className="font-body text-base leading-7 text-zinc-700">
              We are recording the official audiobook edition of{' '}
              <em>Muted Masculinity: Why Men Don&apos;t Speak Up</em>. It will
              be available exclusively here on ChiAkomas.com with flexible
              chapter-by-chapter unlocks using community coins/credits, or as a
              full-book bundle.
            </p>

            <div className="border border-zinc-200 bg-white p-6">
              <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
                Get Notified When Chapters Drop
              </h2>
              <p className="mt-1 mb-4 font-body text-sm text-zinc-600">
                Join the waitlist to receive launch updates and earn the{' '}
                <strong>Audiobook Pioneer</strong> badge.
              </p>
              <WaitlistForm defaultEmail={userEmail} />
            </div>

            <div className="border border-zinc-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-2xl tracking-[0.05em] text-zinc-950">
                  Chapter Roadmap
                </h2>
                <Link
                  href="/book"
                  className="font-body text-xs uppercase tracking-[0.16em] text-[#A95633] hover:underline"
                >
                  Read Book Details →
                </Link>
              </div>

              {chapters.length === 0 ? (
                <p className="mt-3 font-body text-sm text-zinc-600">
                  Chapters are currently in studio production. Check back soon
                  for the chapter-by-chapter tracklist and free preview!
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-zinc-200">
                  {chapters.map((ch) => (
                    <li
                      key={ch.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="font-body text-sm font-semibold text-zinc-950">
                          Chapter {ch.chapter_number}: {ch.title}
                        </p>
                        {ch.description ? (
                          <p className="font-body text-xs text-zinc-600">
                            {ch.description}
                          </p>
                        ) : null}
                      </div>
                      <span className="border border-zinc-300 bg-zinc-50 px-2.5 py-1 font-body text-[11px] uppercase tracking-[0.14em] text-zinc-700">
                        {ch.is_free_preview
                          ? 'Free Preview'
                          : `${ch.coin_cost} Coins`}{' '}
                        · {ch.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </Container>
    </main>
  )
}
