import type { Metadata } from 'next'
import BookPage, { metadata as bookMetadata } from '../book/page'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  ...bookMetadata,
  openGraph: {
    ...bookMetadata.openGraph,
    url: '/muted-masculinity',
  },
}

export default BookPage
