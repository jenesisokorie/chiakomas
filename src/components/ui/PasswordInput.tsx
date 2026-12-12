'use client'

import { useState, type InputHTMLAttributes } from 'react'

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

export function PasswordInput({
  className = '',
  ...props
}: PasswordInputProps): React.JSX.Element {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`${className} pr-16`.trim()}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-2 -translate-y-1/2 px-2 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-600 hover:text-[#A95633]"
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}
