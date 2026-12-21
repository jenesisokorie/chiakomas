'use client'

import { PasswordInput } from '@/components/ui/PasswordInput'
import {
  resetPasswordSchema,
  updateEmailSchema,
  updateProfileSchema,
} from '@/lib/schemas'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface AccountSettingsFormProps {
  profile: Profile
}

export function AccountSettingsForm({
  profile,
}: AccountSettingsFormProps): React.JSX.Element {
  const router = useRouter()

  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [username, setUsername] = useState(profile.username ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)

  const [newEmail, setNewEmail] = useState(profile.email)
  const [emailMsg, setEmailMsg] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const [savingEmail, setSavingEmail] = useState(false)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const [savingPassword, setSavingPassword] = useState(false)

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setProfileMsg({ type: 'err', text: 'Please select an image file.' })
      return
    }
    setProfileMsg(null)
    setUploadingAvatar(true)
    try {
      const supabase = createClient()
      const ext = file.name.split('.').pop() || 'png'
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true })

      if (uploadErr) {
        setProfileMsg({ type: 'err', text: uploadErr.message })
        return
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(path)

      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', profile.id)

      if (updateErr) {
        setProfileMsg({ type: 'err', text: updateErr.message })
        return
      }

      setAvatarUrl(publicUrl)
      setProfileMsg({ type: 'ok', text: 'Avatar updated.' })
      router.refresh()
    } catch {
      setProfileMsg({ type: 'err', text: 'Failed to upload avatar.' })
    } finally {
      setUploadingAvatar(false)
      e.target.value = ''
    }
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault()
    setProfileMsg(null)

    const parsed = updateProfileSchema.safeParse({ fullName, username, bio })
    if (!parsed.success) {
      setProfileMsg({
        type: 'err',
        text: parsed.error.issues[0]?.message ?? 'Invalid profile fields',
      })
      return
    }

    setSavingProfile(true)
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: parsed.data.fullName,
          username: parsed.data.username || null,
          bio: parsed.data.bio || null,
        })
        .eq('id', profile.id)

      if (error) {
        setProfileMsg({ type: 'err', text: error.message })
        return
      }

      setProfileMsg({ type: 'ok', text: 'Profile updated.' })
      router.refresh()
    } catch {
      setProfileMsg({ type: 'err', text: 'Failed to update profile.' })
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleEmailChange(e: React.FormEvent) {
    e.preventDefault()
    setEmailMsg(null)

    const parsed = updateEmailSchema.safeParse({ email: newEmail })
    if (!parsed.success) {
      setEmailMsg({
        type: 'err',
        text: parsed.error.issues[0]?.message ?? 'Invalid email',
      })
      return
    }

    if (parsed.data.email === profile.email) {
      setEmailMsg({ type: 'err', text: 'That is already your current email.' })
      return
    }

    setSavingEmail(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({
        email: parsed.data.email,
      })

      if (error) {
        setEmailMsg({ type: 'err', text: error.message })
        return
      }

      setEmailMsg({
        type: 'ok',
        text: 'Confirmation link sent to your new email address.',
      })
    } catch {
      setEmailMsg({ type: 'err', text: 'Failed to request email change.' })
    } finally {
      setSavingEmail(false)
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault()
    setPasswordMsg(null)

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
    if (!parsed.success) {
      setPasswordMsg({
        type: 'err',
        text: parsed.error.issues[0]?.message ?? 'Invalid password',
      })
      return
    }

    setSavingPassword(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      })

      if (error) {
        setPasswordMsg({ type: 'err', text: error.message })
        return
      }

      setPassword('')
      setConfirmPassword('')
      setPasswordMsg({ type: 'ok', text: 'Password updated successfully.' })
    } catch {
      setPasswordMsg({ type: 'err', text: 'Failed to update password.' })
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <div className="space-y-10">
      <form
        onSubmit={handleProfileSave}
        className="border border-zinc-200 bg-white p-6 sm:p-8"
      >
        <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
          Profile Details
        </h2>

        <div className="mt-5 flex flex-wrap items-center gap-5 border-b border-zinc-100 pb-6">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName || 'Profile avatar'}
              className="h-16 w-16 rounded-full border border-zinc-200 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100 font-heading text-2xl text-zinc-700">
              {(fullName || profile.email).slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <label
              htmlFor="avatarUpload"
              className="inline-flex h-10 cursor-pointer items-center border border-zinc-300 bg-white px-4 font-body text-xs uppercase tracking-[0.16em] text-zinc-800 hover:border-[#A95633] hover:text-[#A95633]"
            >
              {uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}
            </label>
            <input
              id="avatarUpload"
              type="file"
              accept="image/*"
              disabled={uploadingAvatar}
              onChange={handleAvatarUpload}
              className="sr-only"
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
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
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="username"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. chi_reader"
              className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="bio"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Bio
            </label>
            <textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the community a little about yourself..."
              className="mt-2 w-full border border-zinc-300 p-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
          </div>
        </div>

        {profileMsg ? (
          <p
            className={`mt-4 font-body text-sm ${
              profileMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {profileMsg.text}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={savingProfile}
          className="mt-6 inline-flex h-11 items-center border border-zinc-950 bg-zinc-950 px-6 font-body text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-[#A95633] hover:bg-[#A95633] disabled:opacity-60"
        >
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <form
          onSubmit={handleEmailChange}
          className="border border-zinc-200 bg-white p-6 sm:p-8"
        >
          <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
            Change Email
          </h2>
          <div className="mt-5">
            <label
              htmlFor="newEmail"
              className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
            >
              Email Address
            </label>
            <input
              id="newEmail"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
            />
          </div>
          {emailMsg ? (
            <p
              className={`mt-3 font-body text-sm ${
                emailMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {emailMsg.text}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={savingEmail}
            className="mt-5 inline-flex h-11 items-center border border-zinc-950 px-6 font-body text-xs uppercase tracking-[0.18em] text-zinc-950 transition-colors hover:border-[#A95633] hover:text-[#A95633] disabled:opacity-60"
          >
            {savingEmail ? 'Sending...' : 'Update Email'}
          </button>
        </form>

        <form
          onSubmit={handlePasswordChange}
          className="border border-zinc-200 bg-white p-6 sm:p-8"
        >
          <h2 className="font-heading text-3xl tracking-[0.06em] text-zinc-950">
            Change Password
          </h2>
          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="newPassword"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                New Password
              </label>
              <PasswordInput
                id="newPassword"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="confirmNewPassword"
                className="block font-body text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700"
              >
                Confirm Password
              </label>
              <PasswordInput
                id="confirmNewPassword"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-2 h-11 w-full border border-zinc-300 px-3 font-body text-sm focus:border-[#A95633] focus:outline-none"
              />
            </div>
          </div>
          {passwordMsg ? (
            <p
              className={`mt-3 font-body text-sm ${
                passwordMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {passwordMsg.text}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={savingPassword}
            className="mt-5 inline-flex h-11 items-center border border-zinc-950 px-6 font-body text-xs uppercase tracking-[0.18em] text-zinc-950 transition-colors hover:border-[#A95633] hover:text-[#A95633] disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex h-11 items-center border border-red-300 px-6 font-body text-xs uppercase tracking-[0.18em] text-red-700 transition-colors hover:bg-red-50"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
