'use client'

import { AuthCard } from '@/components/auth/AuthCard'
import { forgotPasswordSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useState } from 'react'

export default function ForgotPasswordPage(): React.JSX.Element {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid email')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const origin = window.location.origin
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        {
          redirectTo: `${origin}/auth/callback?next=/reset-password`,
        }
      )

      if (resetError) {
        setError(resetError.message)
        return
      }

      setSent(true)
    } catch {
      setError('Unable to send reset link right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Account Recovery"
      title="Forgot Password"
      description="Enter your email address and we will send you a password reset link."
      footer={
        <p>
          Remembered your password?{' '}
          <Link
            href="/login"
            className="font-semibold text-zinc-950 underline decoration-[#A95633] underline-offset-4 hover:text-[#A95633]"
          >
            Back to Sign In
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="border border-emerald-300 bg-emerald-50 p-5 font-body text-sm leading-6 text-emerald-900">
          <p className="font-semibold">Reset link sent</p>
          <p className="mt-1">
            If an account exists for <strong>{email}</strong>, check your email
            for instructions to reset your password.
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

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center border border-zinc-950 bg-zinc-950 font-body text-sm uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
