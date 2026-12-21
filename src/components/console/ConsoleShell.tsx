'use client'

import {
  canCreatePosts,
  canManageUsers,
  canModerateContent,
  canReviewPosts,
  canViewAuditLogs,
} from '@/lib/rbac'
import type { UserRole } from '@/types/database'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

interface ConsoleShellProps {
  role: UserRole
  displayName: string
  children: ReactNode
}

interface NavLink {
  href: string
  label: string
  visible: boolean
}

export function ConsoleShell({
  role,
  displayName,
  children,
}: ConsoleShellProps): React.JSX.Element {
  const pathname = usePathname()

  const links: NavLink[] = [
    { href: '/console', label: 'Overview', visible: true },
    { href: '/console/users', label: 'Users & Roles', visible: canManageUsers(role) },
    { href: '/console/catalog', label: 'Catalog', visible: canManageUsers(role) },
    { href: '/console/badges', label: 'Badges', visible: canManageUsers(role) },
    {
      href: '/console/posts',
      label: canReviewPosts(role) ? 'Posts & Review' : 'Posts Studio',
      visible: canCreatePosts(role) || canReviewPosts(role),
    },
    {
      href: '/console/audiobook',
      label: 'Audiobook',
      visible: canCreatePosts(role),
    },
    {
      href: '/console/moderation',
      label: 'Moderation',
      visible: canModerateContent(role),
    },
    {
      href: '/console/audit',
      label: 'Audit Logs',
      visible: canViewAuditLogs(role),
    },
  ].filter((item) => item.visible)

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-950">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="font-heading text-2xl tracking-[0.14em] text-zinc-950 hover:text-[#A95633]"
            >
              CHI AKOMAS
            </Link>
            <span className="hidden border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-body text-[11px] uppercase tracking-[0.15em] text-zinc-700 sm:inline-block">
              Console · {role}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden truncate font-body text-xs text-zinc-600 md:inline">
              {displayName}
            </span>
            <Link
              href="/account"
              className="inline-flex h-9 items-center border border-zinc-300 px-3 font-body text-xs uppercase tracking-[0.14em] text-zinc-800 hover:border-[#A95633] hover:text-[#A95633]"
            >
              Account
            </Link>
            <Link
              href="/feed"
              className="inline-flex h-9 items-center border border-zinc-950 bg-zinc-950 px-3 font-body text-xs uppercase tracking-[0.14em] text-white hover:border-[#A95633] hover:bg-[#A95633]"
            >
              View Site
            </Link>
          </div>
        </div>

        {/* Mobile horizontal scrollable nav */}
        <nav
          aria-label="Console mobile navigation"
          className="flex gap-1 overflow-x-auto border-t border-zinc-200 bg-zinc-50 px-4 py-2 lg:hidden"
        >
          {links.map((link) => {
            const active =
              link.href === '/console'
                ? pathname === '/console'
                : pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 border px-3 py-1.5 font-body text-xs uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-[#A95633] hover:text-[#A95633]'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:py-8">
        <aside className="hidden lg:block">
          <nav
            aria-label="Console sidebar navigation"
            className="sticky top-24 space-y-1.5 border border-zinc-200 bg-white p-3"
          >
            {links.map((link) => {
              const active =
                link.href === '/console'
                  ? pathname === '/console'
                  : pathname.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-3 py-2.5 font-body text-xs uppercase tracking-[0.16em] transition-colors ${
                    active
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-[#A95633]'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  )
}
