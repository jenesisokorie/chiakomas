import { Container } from '@/components/layout/Container'
import type { ReactNode } from 'react'

interface AuthCardProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthCard({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthCardProps): React.JSX.Element {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center bg-zinc-100 pt-28 pb-20 text-zinc-950"
    >
      <Container>
        <div className="mx-auto w-full max-w-md border border-zinc-200 bg-white p-8 shadow-sm sm:p-10">
          <p className="font-body text-xs font-semibold uppercase tracking-[0.28em] text-[#A95633]">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-heading text-4xl tracking-[0.06em] text-zinc-950 sm:text-5xl">
            {title}
          </h1>
          <p className="mt-2 font-body text-sm leading-6 text-zinc-600">
            {description}
          </p>

          <div className="mt-8">{children}</div>

          {footer ? (
            <div className="mt-6 border-t border-zinc-200 pt-5 text-center font-body text-sm text-zinc-600">
              {footer}
            </div>
          ) : null}
        </div>
      </Container>
    </main>
  )
}
