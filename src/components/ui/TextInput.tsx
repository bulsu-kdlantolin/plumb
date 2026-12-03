import type { ComponentProps } from 'react'

export function TextInput({ className = '', ...props }: ComponentProps<'input'>) {
  return <input aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']} {...props} className={`plumb-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:border-[var(--border-focus)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`} />
}

export function TextArea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} className={`plumb-input plumb-textarea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:border-[var(--border-focus)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`} />
}
