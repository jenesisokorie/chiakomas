'use client'

import { AuthCard } from '@/components/auth/AuthCard'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { resetPasswordSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function ResetPasswordPage(): React.JSX.Element {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid password')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      })

      if (updateError) {
        setError(updateError.message)
        return
      }

      router.push('/account?updated=password')
      router.refresh()
    } catch {
      setError('Unable to update password right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Security"
      title="Reset Password"
      description="Choose a strong new password for your account."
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
            htmlFor="password"
            className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
          >
            New Password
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

        <div>
          <label
            htmlFor="confirmPassword"
            className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
          >
            Confirm New Password
          </label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-2 h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm text-zinc-950 focus:border-[#A95633] focus:outline-none"
            placeholder="Re-enter new password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center border border-zinc-950 bg-zinc-950 font-body text-sm uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </AuthCard>
  )
}
