'use client'

import { Container } from '@/components/layout/Container'
import { createClient } from '@/lib/supabase/client'
import * as Dialog from '@radix-ui/react-dialog'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

type NavigationSection =
  | 'home'
  | 'about'
  | 'gallery'
  | 'music'
  | 'feed'
  | 'contact'
  | 'account'

interface NavigationItem {
  label: string
  href: string
  value: NavigationSection
}

const navigationItems: NavigationItem[] = [
  { label: 'Home', href: '/#home', value: 'home' },
  { label: 'About', href: '/#about', value: 'about' },
  { label: 'Gallery', href: '/#gallery', value: 'gallery' },
  { label: 'Music', href: '/#music', value: 'music' },
  { label: 'Feed', href: '/feed', value: 'feed' },
  { label: 'Contact', href: '/#contact', value: 'contact' },
]

const isNavigationSection = (value: string): value is NavigationSection => {
  return navigationItems.some((item) => item.value === value)
}

export function Header(): React.JSX.Element {
  const pathname = usePathname()
  const [activeSection, setActiveSection] = useState<NavigationSection>('home')
  const [signedInName, setSignedInName] = useState<string | null>(null)

  useEffect(() => {
    try {
      const supabase = createClient()
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          const full = (user.user_metadata?.full_name as string | undefined)?.trim()
          setSignedInName(full ? full.split(/\s+/)[0] : 'Account')
        } else {
          setSignedInName(null)
        }
      })

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const full = (
            session.user.user_metadata?.full_name as string | undefined
          )?.trim()
          setSignedInName(full ? full.split(/\s+/)[0] : 'Account')
        } else {
          setSignedInName(null)
        }
      })

      return () => {
        subscription.unsubscribe()
      }
    } catch {
      return undefined
    }
  }, [])

  useEffect(() => {
    const updateActiveSection = (): void => {
      const hash = window.location.hash.replace('#', '')

      if (isNavigationSection(hash)) {
        setActiveSection(hash)
        return
      }

      if (pathname.startsWith('/feed')) {
        setActiveSection('feed')
        return
      }

      if (
        pathname.startsWith('/account') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/signup')
      ) {
        setActiveSection('account')
        return
      }

      if (pathname === '/') {
        setActiveSection('home')
      }
    }

    updateActiveSection()

    window.addEventListener('hashchange', updateActiveSection)

    return () => {
      window.removeEventListener('hashchange', updateActiveSection)
    }
  }, [pathname])

  return (
    <header className="fixed top-0 left-0 z-50 w-full border-b border-zinc-200 bg-white">
      <Container>
        <div className="flex h-20 items-center justify-between">
          <Link
            href="/#home"
            className="font-heading text-3xl tracking-[0.18em] text-zinc-950 transition-colors hover:text-[#A95633]"
            onClick={() => setActiveSection('home')}
          >
            CHI AKOMAS
          </Link>

          <nav
            className="hidden items-center gap-10 md:flex"
            aria-label="Main navigation"
          >
            {navigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activeSection === item.value ? 'page' : undefined}
                className={`text-sm font-medium uppercase tracking-[0.2em] transition-colors hover:text-[#A95633] ${
                  activeSection === item.value
                    ? 'text-[#A95633]'
                    : 'text-zinc-950'
                }`}
                onClick={() => setActiveSection(item.value)}
              >
                {item.label}
              </Link>
            ))}

            {signedInName ? (
              <Link
                href="/account"
                aria-current={activeSection === 'account' ? 'page' : undefined}
                className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] transition-colors hover:border-[#A95633] hover:text-[#A95633] ${
                  activeSection === 'account'
                    ? 'border-[#A95633] text-[#A95633]'
                    : 'border-zinc-300 text-zinc-950'
                }`}
                onClick={() => setActiveSection('account')}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-emerald-600"
                />
                {signedInName}
              </Link>
            ) : (
              <Link
                href="/login"
                aria-current={activeSection === 'account' ? 'page' : undefined}
                className={`text-sm font-medium uppercase tracking-[0.2em] transition-colors hover:text-[#A95633] ${
                  activeSection === 'account'
                    ? 'text-[#A95633]'
                    : 'text-zinc-950'
                }`}
                onClick={() => setActiveSection('account')}
              >
                Sign In
              </Link>
            )}
          </nav>

          <Dialog.Root>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 md:hidden"
                aria-label="Open navigation menu"
              >
                <span className="h-0.5 w-6 bg-zinc-950" />
                <span className="h-0.5 w-6 bg-zinc-950" />
                <span className="h-0.5 w-6 bg-zinc-950" />
              </button>
            </Dialog.Trigger>

            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />

              <Dialog.Content className="fixed top-0 right-0 z-50 flex h-full w-80 max-w-[85vw] flex-col bg-white px-8 py-8 shadow-xl">
                <div className="flex items-center justify-between">
                  <Dialog.Title className="font-heading text-2xl tracking-[0.18em] text-zinc-950">
                    MENU
                  </Dialog.Title>

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center text-3xl leading-none text-zinc-950"
                      aria-label="Close navigation menu"
                    >
                      ×
                    </button>
                  </Dialog.Close>
                </div>

                <nav
                  className="mt-12 flex flex-col gap-8"
                  aria-label="Mobile navigation"
                >
                  {navigationItems.map((item) => (
                    <Dialog.Close asChild key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={
                          activeSection === item.value ? 'page' : undefined
                        }
                        className={`text-lg font-medium uppercase tracking-[0.2em] transition-colors hover:text-[#A95633] ${
                          activeSection === item.value
                            ? 'text-[#A95633]'
                            : 'text-zinc-950'
                        }`}
                        onClick={() => setActiveSection(item.value)}
                      >
                        {item.label}
                      </Link>
                    </Dialog.Close>
                  ))}

                  <Dialog.Close asChild>
                    {signedInName ? (
                      <Link
                        href="/account"
                        className="inline-flex items-center gap-2.5 text-lg font-medium uppercase tracking-[0.2em] text-zinc-950 transition-colors hover:text-[#A95633]"
                        onClick={() => setActiveSection('account')}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full bg-emerald-600"
                        />
                        {signedInName}
                      </Link>
                    ) : (
                      <Link
                        href="/login"
                        className="text-lg font-medium uppercase tracking-[0.2em] text-zinc-950 transition-colors hover:text-[#A95633]"
                        onClick={() => setActiveSection('account')}
                      >
                        Sign In
                      </Link>
                    )}
                  </Dialog.Close>
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </Container>
    </header>
  )
}
