'use client'

import { PasswordInput } from '@/components/ui/PasswordInput'
import { loginSchema, signupSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import * as Dialog from '@radix-ui/react-dialog'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface AuthPromptDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  actionLabel?: string
}

export function AuthPromptDialog({
  open,
  onOpenChange,
  actionLabel = 'join the conversation',
}: AuthPromptDialogProps): React.JSX.Element {
  const router = useRouter()
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [signupSent, setSignupSent] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    const supabase = createClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        onOpenChange(false)
        router.refresh()
      }
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [open, onOpenChange, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const supabase = createClient()

      if (mode === 'signup') {
        const parsed = signupSchema.safeParse({ fullName, email, password })
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid details')
          return
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: { full_name: parsed.data.fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname)}`,
          },
        })

        if (signUpError) {
          setError(signUpError.message)
          return
        }

        if (data.session) {
          onOpenChange(false)
          router.refresh()
        } else {
          setSignupSent(true)
        }
      } else {
        const parsed = loginSchema.safeParse({ email, password })
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid credentials')
          return
        }

        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        })

        if (signInError) {
          setError(signInError.message)
          return
        }

        onOpenChange(false)
        router.refresh()
      }
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-zinc-200 bg-white p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-body text-xs font-semibold uppercase tracking-[0.22em] text-[#A95633]">
                Community Access
              </p>
              <Dialog.Title className="mt-1 font-heading text-3xl tracking-[0.05em] text-zinc-950">
                {mode === 'signup' ? 'Quick Sign Up' : 'Welcome Back'}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center text-2xl text-zinc-500 hover:text-zinc-950"
              >
                ×
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-1 font-body text-sm text-zinc-600">
            Create a free account or sign in to {actionLabel} and earn
            participation badges.
          </Dialog.Description>

          <div className="mt-5 grid grid-cols-2 border border-zinc-200">
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError(null)
                setSignupSent(false)
              }}
              className={`h-10 font-body text-xs uppercase tracking-[0.16em] ${
                mode === 'signup'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-50 text-zinc-700'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
                setSignupSent(false)
              }}
              className={`h-10 font-body text-xs uppercase tracking-[0.16em] ${
                mode === 'login'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-50 text-zinc-700'
              }`}
            >
              Sign In
            </button>
          </div>

          {signupSent ? (
            <div className="mt-5 border border-emerald-300 bg-emerald-50 p-4 font-body text-sm text-emerald-900">
              Confirmation email sent to <strong>{email}</strong>. Verify your
              inbox to start participating!
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error ? (
                <div className="border border-red-300 bg-red-50 px-3 py-2 font-body text-xs text-red-800">
                  {error}
                </div>
              ) : null}

              {mode === 'signup' ? (
                <div>
                  <label
                    htmlFor="modalFullName"
                    className="block font-body text-xs font-semibold uppercase tracking-[0.16em] text-zinc-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="modalFullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 h-10 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                  />
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="modalEmail"
                  className="block font-body text-xs font-semibold uppercase tracking-[0.16em] text-zinc-700"
                >
                  Email
                </label>
                <input
                  id="modalEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="modalPassword"
                    className="block font-body text-xs font-semibold uppercase tracking-[0.16em] text-zinc-700"
                  >
                    Password
                  </label>
                  {mode === 'login' ? (
                    <Link
                      href="/forgot-password"
                      onClick={() => onOpenChange(false)}
                      className="font-body text-xs text-zinc-600 underline"
                    >
                      Forgot?
                    </Link>
                  ) : null}
                </div>
                <PasswordInput
                  id="modalPassword"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center border border-zinc-950 bg-zinc-950 font-body text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'signup'
                    ? 'Create Free Account'
                    : 'Sign In'}
              </button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
