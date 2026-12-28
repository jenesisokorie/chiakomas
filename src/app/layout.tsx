import { PwaRegistrar } from '@/components/pwa/PwaRegistrar'
import type { Metadata } from 'next'
import { Bebas_Neue, Lora } from 'next/font/google'
import './globals.css'

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-heading',
})

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-body',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.chiakomas.com'
const rootCoverUrl = new URL('/images/og/chi-akomas-og.jpg', siteUrl).toString()

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Chi Akomas — Writer',
    template: '%s | Chi Akomas',
  },
  description:
    'US based Nigerian author, speaker, gospel recording artist communication educator, and digital content strategist dedicated to empowering people to live with purpose, confidence, and authentic leadership.',
  openGraph: {
    title: 'Chi Akomas — Writer',
    description:
      'Discover Muted Masculity - Why men don’t speak up, an important addition to the increasing discussion about men’s mental and emotional well-being, a healthy definition of masculinity.',
    siteName: 'Chi Akomas',
    url: siteUrl,
    images: [
      {
        url: rootCoverUrl,
        width: 862,
        height: 1200,
        alt: 'Chi Akomas, author of Muted Masculity',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Chi Akomas — Writer',
    description:
      'Discover Muted Masculity - Why men don’t speak up, an important addition to the increasing discussion about men’s mental and emotional well-being, a healthy definition of masculinity.',
    images: [rootCoverUrl],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${bebasNeue.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  )
}
