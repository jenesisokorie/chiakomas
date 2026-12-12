import { Container } from '@/components/layout/Container'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Purchase Muted Masculinity | Chi Akomas',
  description:
    'Choose your preferred platform to purchase Muted Masculinity by Chi Akomas.',
}

export default function BuyPage(): React.JSX.Element {
  // Update these URLs with the actual links to the other platforms
  const purchaseOptions = [
    {
      platform: 'eBooks2go',
      url: 'https://www.ebooks2go.com/family-relationships/muted-masculinity',
    },
    { platform: 'Selar', url: 'https://selar.com/75478s19v9' },
    {
      platform: 'Amazon US',
      url: 'https://www.amazon.com/Muted-Masculinity-Why-Dont-Speak/dp/1545766940',
    },
    {
      platform: 'Amazon UK',
      url: 'https://www.amazon.com/dp/B0HG7QLS87?linkCode=ogi&th=1&psc=1&language=en_US',
    },
    {
      platform: 'Amazon Canada',
      url: 'https://www.amazon.ca/Muted-Masculinity-Why-Dont-Speak-ebook/dp/B0HG7QLS87',
    },
    {
      platform: 'Apple Books',
      url: 'https://books.apple.com/us/book/muted-masculinity-why-men-dont-speak-up/id6804200731',
    },
    {
      platform: 'Barnes & Noble',
      url: 'https://www.barnesandnoble.com/w/muted-masculinity-chi-akomas/1151165618?ean=9781545766941',
    },
    {
      platform: 'Google Play Books',
      url: 'https://play.google.com/store/books/details/Chi_Akomas_Muted_Masculinity_Why_Men_Don_t_Speak_U?id=_JkEEgAAQBAJ',
    },
    {
      platform: 'Kobo',
      url: 'https://www.kobo.com/us/en/ebook/muted-masculinity-why-men-don-t-speak-up',
    },
    {
      platform: 'Booktopia',
      url: 'https://www.booktopia.com.au/muted-masculinity-why-men-don-t-speak-up--chi-akomas/ebook/9781545766958',
    },
    {
      platform: 'Gandhi',
      url: 'https://www.gandhi.com.mx/muted-masculinity--why-men-don%E2%80%99t-speak-up--9781545766958/p?srsltid=AfmBOopCr7V5N8PF0E9tMpjxOl0xXWYXcLZPfH-jdDbH04xbksrz5CEY',
    },
  ]

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-6 py-32 text-zinc-950">
      <Container>
        <div className="mx-auto w-full max-w-lg text-center">
          <p className="mb-5 font-body text-sm font-semibold uppercase tracking-[0.3em] text-[#A95633]">
            Get your copy
          </p>

          <h1 className="font-heading text-5xl leading-none tracking-[0.04em] sm:text-6xl">
            CHOOSE PLATFORM
          </h1>

          <p className="mt-6 font-body text-lg leading-8 text-zinc-700">
            Select your preferred store below to purchase{' '}
            <em>Muted Masculinity</em>.
          </p>

          <div className="mt-10 border border-zinc-200 bg-white p-6 text-left">
            <p className="font-body text-xs font-semibold uppercase tracking-[0.22em] text-[#A95633]">
              Direct From ChiAkomas.com
            </p>
            <h2 className="mt-1 font-heading text-3xl tracking-[0.04em] text-zinc-950">
              Direct Editions & Audiobook
            </h2>
            <p className="mt-2 font-body text-sm leading-6 text-zinc-600">
              Direct digital eBook downloads, signed physical copies, and
              coin-unlocked audiobook chapters are launching soon with Stripe,
              Apple Pay, Google Pay, and regional checkout support.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/audiobook"
                className="inline-flex h-11 items-center border border-zinc-950 bg-zinc-950 px-5 font-body text-xs uppercase tracking-[0.16em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633]"
              >
                Join Audiobook Waitlist
              </Link>
              <Link
                href="/#contact"
                className="inline-flex h-11 items-center border border-zinc-300 px-5 font-body text-xs uppercase tracking-[0.16em] text-zinc-800 transition-colors hover:border-[#A95633] hover:text-[#A95633]"
              >
                Request Signed Copy
              </Link>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4">
            {purchaseOptions.map((option) => (
              <a
                key={option.platform}
                href={option.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-16 items-center justify-center border border-zinc-950 bg-zinc-950 px-6 font-body text-lg text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633]"
              >
                Buy on {option.platform}
              </a>
            ))}
          </div>

          <div className="mt-12">
            <Link
              href="/book"
              className="inline-flex font-body text-base text-zinc-500 transition-colors hover:text-zinc-950"
            >
              ← Back to book details
            </Link>
          </div>
        </div>
      </Container>
    </main>
  )
}
