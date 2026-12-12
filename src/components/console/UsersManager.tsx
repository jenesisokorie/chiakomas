'use client'

import {
  toggleUserSuspensionAction,
  updateUserRoleAction,
} from '@/app/console/users/actions'
import { ALL_ROLES, canAssignRole } from '@/lib/rbac'
import type { Profile, UserRole } from '@/types/database'
import { useState, useTransition } from 'react'

interface UsersManagerProps {
  users: Profile[]
  actorRole: UserRole
  actorId: string
}

export function UsersManager({
  users,
  actorRole,
  actorId,
}: UsersManagerProps): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      u.email.toLowerCase().includes(q) ||
      (u.full_name ?? '').toLowerCase().includes(q) ||
      (u.username ?? '').toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    )
  })

  function onRoleChange(targetId: string, role: UserRole) {
    setMessage(null)
    startTransition(async () => {
      const res = await updateUserRoleAction(targetId, role)
      if (res.error) setMessage(res.error)
      else setMessage('User role updated.')
    })
  }

  function onToggleSuspend(targetId: string, suspend: boolean) {
    setMessage(null)
    startTransition(async () => {
      const res = await toggleUserSuspensionAction(targetId, suspend)
      if (res.error) setMessage(res.error)
      else setMessage(suspend ? 'User suspended.' : 'User restored.')
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, username, or role..."
          className="h-11 w-full border border-zinc-300 bg-white px-3 font-body text-sm focus:border-[#A95633] focus:outline-none sm:max-w-sm"
        />
        {message ? (
          <p className="font-body text-sm text-[#A95633]">{message}</p>
        ) : null}
      </div>

      {/* Mobile card view */}
      <div className="space-y-3 md:hidden">
        {filtered.map((u) => (
          <div
            key={u.id}
            className="border border-zinc-200 bg-white p-4 space-y-3"
          >
            <div>
              <p className="font-body text-sm font-semibold text-zinc-950">
                {u.full_name || 'Unnamed Member'}
              </p>
              <p className="font-body text-xs text-zinc-600 break-all">
                {u.email}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={`Role for ${u.email}`}
                value={u.role}
                disabled={isPending || u.id === actorId}
                onChange={(e) => onRoleChange(u.id, e.target.value as UserRole)}
                className="h-10 flex-1 border border-zinc-300 bg-white px-2 font-body text-xs uppercase tracking-[0.12em]"
              >
                {ALL_ROLES.map((r) => (
                  <option
                    key={r}
                    value={r}
                    disabled={!canAssignRole(actorRole, r) && r !== u.role}
                  >
                    {r}
                  </option>
                ))}
              </select>

              {u.id !== actorId ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onToggleSuspend(u.id, !u.is_suspended)}
                  className={`h-10 border px-3 font-body text-xs uppercase tracking-[0.12em] ${
                    u.is_suspended
                      ? 'border-emerald-300 text-emerald-700'
                      : 'border-red-300 text-red-700'
                  }`}
                >
                  {u.is_suspended ? 'Restore' : 'Suspend'}
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table view */}
      <div className="hidden overflow-x-auto border border-zinc-200 bg-white md:block">
        <table className="w-full text-left font-body text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-[0.15em] text-zinc-600">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {filtered.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-950">
                    {u.full_name || 'Unnamed Member'}
                  </p>
                  <p className="text-xs text-zinc-600">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    disabled={isPending || u.id === actorId}
                    onChange={(e) =>
                      onRoleChange(u.id, e.target.value as UserRole)
                    }
                    className="h-9 border border-zinc-300 bg-white px-2 text-xs uppercase tracking-[0.12em]"
                  >
                    {ALL_ROLES.map((r) => (
                      <option
                        key={r}
                        value={r}
                        disabled={!canAssignRole(actorRole, r) && r !== u.role}
                      >
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block px-2 py-0.5 text-xs uppercase tracking-[0.12em] ${
                      u.is_suspended
                        ? 'bg-red-50 text-red-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {u.is_suspended ? 'Suspended' : 'Active'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {u.id !== actorId ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onToggleSuspend(u.id, !u.is_suspended)}
                      className="border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-[0.12em] hover:border-[#A95633] hover:text-[#A95633]"
                    >
                      {u.is_suspended ? 'Restore' : 'Suspend'}
                    </button>
                  ) : (
                    <span className="text-xs text-zinc-400">You</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
