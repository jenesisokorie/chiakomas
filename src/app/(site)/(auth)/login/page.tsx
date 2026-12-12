'use client'

import { AuthCard } from '@/components/auth/AuthCard'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { loginSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

function LoginForm(): React.JSX.Element {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = searchParams.get('next') ?? '/account'
  const urlError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(
    urlError ? 'Authentication failed or link expired. Please try again.' : null
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    const safeNext = nextPath.startsWith('/') ? nextPath : '/account'

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        router.replace(safeNext)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        router.replace(safeNext)
        router.refresh()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [nextPath, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      })

      if (signInError) {
        setError(signInError.message)
        return
      }

      const safeNext = nextPath.startsWith('/') ? nextPath : '/account'
      router.push(safeNext)
      router.refresh()
    } catch {
      setError('Unable to sign in right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Community"
      title="Sign In"
      description="Access your account, badges, feed discussions, and audiobook updates."
      footer={
        <p>
          New here?{' '}
          <Link
            href="/signup"
            className="font-semibold text-zinc-950 underline decoration-[#A95633] underline-offset-4 hover:text-[#A95633]"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="border border-red-300 bg-red-50 px-4 py-3 font-body text-sm text-red-800"
          >
            {error}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="email"
            className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="font-body text-xs text-zinc-600 underline underline-offset-4 hover:text-[#A95633]"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center border border-zinc-950 bg-zinc-950 font-body text-sm uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
        >
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
    </AuthCard>
  )
}

export default function LoginPage(): React.JSX.Element {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
