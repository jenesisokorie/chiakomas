import { Container } from '@/components/layout/Container'
import Link from 'next/link'

const currentYear = new Date().getFullYear()

const socialLinks = [
  {
    label: 'Whatsapp',
    href: 'https://wa.me/17085276063',
    iconClassName: "[mask-image:url('/icons/whatsapp.svg')] h-8 w-8",
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com/chiakomas',
    iconClassName: "[mask-image:url('/icons/instagram.svg')] h-8 w-8",
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/chiakomas',
    iconClassName: "[mask-image:url('/icons/facebook.svg')] h-8 w-8",
  },
  {
    label: 'TikTok',
    href: 'https://www.tiktok.com/@chiakomas',
    iconClassName: "[mask-image:url('/icons/tiktok.svg')] h-8 w-8",
  },
]

export function Footer(): React.JSX.Element {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 py-10 text-zinc-100">
      <Container>
        <div className="flex flex-col items-center justify-between gap-8 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-heading text-3xl tracking-[0.18em]">
              CHI AKOMAS
            </p>

            <p className="mt-2 font-body text-sm text-zinc-400">
              © {currentYear} Chi Akomas. All rights reserved.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-6 font-body text-xs uppercase tracking-[0.18em] text-zinc-300"
          >
            <Link href="/feed" className="hover:text-[#A95633]">
              Feed
            </Link>
            <Link href="/book" className="hover:text-[#A95633]">
              Book
            </Link>
            <Link href="/audiobook" className="hover:text-[#A95633]">
              Audiobook
            </Link>
            <Link href="/account" className="hover:text-[#A95633]">
              Account
            </Link>
          </nav>

          <nav aria-label="Social links">
            <ul className="flex items-center gap-4">
              {socialLinks.map(({ label, href, iconClassName }) => (
                <li
                  key={href}
                  className="flex h-12 w-12 items-center justify-center"
                >
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="group flex h-12 w-12 items-center justify-center text-zinc-100 transition-colors duration-300 hover:text-[#A95633]"
                  >
                    <span
                      aria-hidden="true"
                      className={`block bg-zinc-100 transition-colors duration-300 group-hover:bg-[#A95633] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] ${iconClassName}`}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  )
}
