'use client'

import {
  deleteCatalogBookAction,
  deleteCatalogMusicAction,
  upsertCatalogBookAction,
  upsertCatalogMusicAction,
} from '@/app/console/catalog/actions'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

interface CatalogBookRow {
  id: string
  slug: string
  title: string
  excerpt: string
  image_url: string
  reading_time: number
  content: string
  sort_order: number
  is_published: boolean
}

interface CatalogMusicRow {
  id: string
  slug: string
  title: string
  excerpt: string
  image_url: string
  release_year: string
  spotify_url: string | null
  apple_music_url: string | null
  youtube_url: string | null
  audiomack_url: string | null
  sort_order: number
  is_published: boolean
}

interface CatalogManagerProps {
  books: CatalogBookRow[]
  music: CatalogMusicRow[]
}

export function CatalogManager({
  books,
  music,
}: CatalogManagerProps): React.JSX.Element {
  const router = useRouter()
  const [tab, setTab] = useState<'books' | 'music'>('books')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Book form state
  const [bookId, setBookId] = useState<string | undefined>(undefined)
  const [bookTitle, setBookTitle] = useState('')
  const [bookSlug, setBookSlug] = useState('')
  const [bookExcerpt, setBookExcerpt] = useState('')
  const [bookImage, setBookImage] = useState('')
  const [bookReadingTime, setBookReadingTime] = useState(2)
  const [bookContent, setBookContent] = useState('')
  const [bookOrder, setBookOrder] = useState(0)
  const [bookPublished, setBookPublished] = useState(true)

  // Music form state
  const [musicId, setMusicId] = useState<string | undefined>(undefined)
  const [musicTitle, setMusicTitle] = useState('')
  const [musicSlug, setMusicSlug] = useState('')
  const [musicExcerpt, setMusicExcerpt] = useState('')
  const [musicImage, setMusicImage] = useState('')
  const [musicYear, setMusicYear] = useState('2026')
  const [spotifyUrl, setSpotifyUrl] = useState('')
  const [appleMusicUrl, setAppleMusicUrl] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [audiomackUrl, setAudiomackUrl] = useState('')
  const [musicOrder, setMusicOrder] = useState(0)
  const [musicPublished, setMusicPublished] = useState(true)

  function resetBookForm() {
    setBookId(undefined)
    setBookTitle('')
    setBookSlug('')
    setBookExcerpt('')
    setBookImage('')
    setBookReadingTime(2)
    setBookContent('')
    setBookOrder(0)
    setBookPublished(true)
  }

  function resetMusicForm() {
    setMusicId(undefined)
    setMusicTitle('')
    setMusicSlug('')
    setMusicExcerpt('')
    setMusicImage('')
    setMusicYear('2026')
    setSpotifyUrl('')
    setAppleMusicUrl('')
    setYoutubeUrl('')
    setAudiomackUrl('')
    setMusicOrder(0)
    setMusicPublished(true)
  }

  function handleSaveBook(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await upsertCatalogBookAction({
        id: bookId,
        title: bookTitle,
        slug: bookSlug,
        excerpt: bookExcerpt,
        imageUrl: bookImage,
        readingTime: bookReadingTime,
        content: bookContent,
        sortOrder: bookOrder,
        isPublished: bookPublished,
      })
      if (res.error) setFeedback(res.error)
      else {
        resetBookForm()
        setFeedback('Book gallery item saved.')
        router.refresh()
      }
    })
  }

  function handleSaveMusic(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await upsertCatalogMusicAction({
        id: musicId,
        title: musicTitle,
        slug: musicSlug,
        excerpt: musicExcerpt,
        imageUrl: musicImage,
        releaseYear: musicYear,
        spotifyUrl,
        appleMusicUrl,
        youtubeUrl,
        audiomackUrl,
        sortOrder: musicOrder,
        isPublished: musicPublished,
      })
      if (res.error) setFeedback(res.error)
      else {
        resetMusicForm()
        setFeedback('Music track saved.')
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('books')}
          className={`h-10 border px-5 font-body text-xs uppercase tracking-[0.16em] ${
            tab === 'books'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-300 bg-white text-zinc-800'
          }`}
        >
          Book Gallery ({books.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('music')}
          className={`h-10 border px-5 font-body text-xs uppercase tracking-[0.16em] ${
            tab === 'music'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-300 bg-white text-zinc-800'
          }`}
        >
          Music Releases ({music.length})
        </button>
      </div>

      {feedback ? (
        <div className="border border-[#A95633] bg-white px-4 py-3 font-body text-sm text-zinc-900">
          {feedback}
        </div>
      ) : null}

      {tab === 'books' ? (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveBook}
            className="space-y-4 border border-zinc-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl text-zinc-950">
                {bookId ? 'Edit Book Gallery Item' : 'Add Book Gallery Item'}
              </h2>
              {bookId ? (
                <button
                  type="button"
                  onClick={resetBookForm}
                  className="font-body text-xs uppercase tracking-[0.14em] text-zinc-500"
                >
                  Cancel Edit
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Title"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="text"
                value={bookSlug}
                onChange={(e) => setBookSlug(e.target.value)}
                placeholder="Slug (auto if blank)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="text"
                required
                value={bookImage}
                onChange={(e) => setBookImage(e.target.value)}
                placeholder="Cover image URL (e.g. /images/stories/...)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm sm:col-span-2"
              />
              <input
                type="number"
                value={bookReadingTime}
                onChange={(e) => setBookReadingTime(Number(e.target.value))}
                placeholder="Reading time (min)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="number"
                value={bookOrder}
                onChange={(e) => setBookOrder(Number(e.target.value))}
                placeholder="Sort order"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
            </div>

            <textarea
              rows={2}
              required
              value={bookExcerpt}
              onChange={(e) => setBookExcerpt(e.target.value)}
              placeholder="Short excerpt"
              className="w-full border border-zinc-300 p-3 font-body text-sm"
            />
            <textarea
              rows={4}
              value={bookContent}
              onChange={(e) => setBookContent(e.target.value)}
              placeholder="Full story / preview text (optional for seeded items)"
              className="w-full border border-zinc-300 p-3 font-body text-sm"
            />

            <label className="flex items-center gap-2 font-body text-sm">
              <input
                type="checkbox"
                checked={bookPublished}
                onChange={(e) => setBookPublished(e.target.checked)}
              />
              Published on website
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
            >
              {bookId ? 'Update Item' : 'Add Item'}
            </button>
          </form>

          <div className="space-y-3">
            {books.map((b) => (
              <div
                key={b.id}
                className="flex flex-col gap-3 border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-heading text-2xl text-zinc-950">
                    {b.title}
                  </p>
                  <p className="font-body text-xs text-zinc-500">
                    /{b.slug} · Order {b.sort_order} ·{' '}
                    {b.is_published ? 'Published' : 'Hidden'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookId(b.id)
                      setBookTitle(b.title)
                      setBookSlug(b.slug)
                      setBookExcerpt(b.excerpt)
                      setBookImage(b.image_url)
                      setBookReadingTime(b.reading_time)
                      setBookContent(b.content)
                      setBookOrder(b.sort_order)
                      setBookPublished(b.is_published)
                    }}
                    className="h-9 border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!window.confirm(`Delete "${b.title}"?`)) return
                      startTransition(async () => {
                        const res = await deleteCatalogBookAction(b.id)
                        if (res.error) setFeedback(res.error)
                        else router.refresh()
                      })
                    }}
                    className="h-9 border border-red-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveMusic}
            className="space-y-4 border border-zinc-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl text-zinc-950">
                {musicId ? 'Edit Music Track' : 'Add Music Track'}
              </h2>
              {musicId ? (
                <button
                  type="button"
                  onClick={resetMusicForm}
                  className="font-body text-xs uppercase tracking-[0.14em] text-zinc-500"
                >
                  Cancel Edit
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={musicTitle}
                onChange={(e) => setMusicTitle(e.target.value)}
                placeholder="Track title"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="text"
                value={musicSlug}
                onChange={(e) => setMusicSlug(e.target.value)}
                placeholder="Slug (auto if blank)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="text"
                required
                value={musicImage}
                onChange={(e) => setMusicImage(e.target.value)}
                placeholder="Cover image URL (e.g. /images/music/...)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm sm:col-span-2"
              />
              <input
                type="text"
                value={musicYear}
                onChange={(e) => setMusicYear(e.target.value)}
                placeholder="Release year"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="number"
                value={musicOrder}
                onChange={(e) => setMusicOrder(Number(e.target.value))}
                placeholder="Sort order"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="url"
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="Spotify URL (optional)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="url"
                value={appleMusicUrl}
                onChange={(e) => setAppleMusicUrl(e.target.value)}
                placeholder="Apple Music URL (optional)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="YouTube URL (optional)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
              <input
                type="url"
                value={audiomackUrl}
                onChange={(e) => setAudiomackUrl(e.target.value)}
                placeholder="Audiomack URL (optional)"
                className="h-11 border border-zinc-300 px-3 font-body text-sm"
              />
            </div>

            <textarea
              rows={3}
              required
              value={musicExcerpt}
              onChange={(e) => setMusicExcerpt(e.target.value)}
              placeholder="Track description"
              className="w-full border border-zinc-300 p-3 font-body text-sm"
            />

            <label className="flex items-center gap-2 font-body text-sm">
              <input
                type="checkbox"
                checked={musicPublished}
                onChange={(e) => setMusicPublished(e.target.checked)}
              />
              Published on website
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="h-11 border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.16em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
            >
              {musicId ? 'Update Track' : 'Add Track'}
            </button>
          </form>

          <div className="space-y-3">
            {music.map((m) => (
              <div
                key={m.id}
                className="flex flex-col gap-3 border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-heading text-2xl text-zinc-950">
                    {m.title}
                  </p>
                  <p className="font-body text-xs text-zinc-500">
                    /{m.slug} · {m.release_year} ·{' '}
                    {m.is_published ? 'Published' : 'Hidden'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMusicId(m.id)
                      setMusicTitle(m.title)
                      setMusicSlug(m.slug)
                      setMusicExcerpt(m.excerpt)
                      setMusicImage(m.image_url)
                      setMusicYear(m.release_year)
                      setSpotifyUrl(m.spotify_url ?? '')
                      setAppleMusicUrl(m.apple_music_url ?? '')
                      setYoutubeUrl(m.youtube_url ?? '')
                      setAudiomackUrl(m.audiomack_url ?? '')
                      setMusicOrder(m.sort_order)
                      setMusicPublished(m.is_published)
                    }}
                    className="h-9 border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!window.confirm(`Delete "${m.title}"?`)) return
                      startTransition(async () => {
                        const res = await deleteCatalogMusicAction(m.id)
                        if (res.error) setFeedback(res.error)
                        else router.refresh()
                      })
                    }}
                    className="h-9 border border-red-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
