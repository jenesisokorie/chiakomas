'use client'

import { AuthCard } from '@/components/auth/AuthCard'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { signupSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function SignupPage(): React.JSX.Element {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        router.replace('/account')
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        router.replace('/account')
        router.refresh()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const parsed = signupSchema.safeParse({ fullName, email, password })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid input')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const origin = window.location.origin
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
          emailRedirectTo: `${origin}/auth/callback?next=/account`,
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      if (data.session) {
        router.push('/account')
        router.refresh()
        return
      }

      setSuccess(true)
    } catch {
      setError('Unable to create account right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Join the Community"
      title="Create Account"
      description="Join discussions, earn participation badges, review Muted Masculinity, and get early audiobook access."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-zinc-950 underline decoration-[#A95633] underline-offset-4 hover:text-[#A95633]"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {success ? (
        <div className="border border-emerald-300 bg-emerald-50 p-5 font-body text-sm leading-6 text-emerald-900">
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-1">
            We sent a confirmation link to <strong>{email}</strong>. Click it to
            activate your account.
          </p>
        </div>
      ) : (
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
              htmlFor="fullName"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-2 h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
              placeholder="Your name"
            />
          </div>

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
            <label
              htmlFor="password"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Password
            </label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
              placeholder="Minimum 8 characters"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center border border-zinc-950 bg-zinc-950 font-body text-sm uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
