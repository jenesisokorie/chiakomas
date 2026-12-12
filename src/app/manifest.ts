import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Chi Akomas — Writer & Community',
    short_name: 'Chi Akomas',
    description:
      'Official community, feed, Muted Masculinity book, and audiobook platform for Chi Akomas.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a0a',
    theme_color: '#0a0a0a',
    icons: [
      {
        src: '/icons/app-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icons/app-icon.png',
        sizes: '1905x2192',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
