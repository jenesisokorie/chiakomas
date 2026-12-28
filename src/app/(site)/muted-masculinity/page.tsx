import type { Metadata } from 'next'
import BookPage, { metadata as bookMetadata } from '../book/page'

export const dynamic = 'force-dynamic'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.chiakomas.com'

export const metadata: Metadata = {
  ...bookMetadata,
  openGraph: {
    ...bookMetadata.openGraph,
    url: new URL('/muted-masculinity', siteUrl).toString(),
  },
}

export default BookPage
