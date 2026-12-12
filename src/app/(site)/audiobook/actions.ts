'use server'

import { awardBadge } from '@/lib/badges'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const waitlistSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

export async function joinAudiobookWaitlistAction(
  email: string
): Promise<{ error?: string; ok?: boolean }> {
  const parsed = waitlistSchema.safeParse({ email })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid email' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase.from('audiobook_waitlist').upsert(
    {
      email: parsed.data.email.toLowerCase(),
      user_id: user?.id ?? null,
    },
    { onConflict: 'email', ignoreDuplicates: true }
  )

  if (error) {
    return { error: error.message }
  }

  if (user) {
    await awardBadge(user.id, 'audiobook-pioneer')
  }

  return { ok: true }
}
