interface PlumbLogoProps {
  size?: number
}

/** A framed plumb bob aligned to a horizontal datum. */
export function PlumbLogo({ size = 26 }: PlumbLogoProps) {
  return (
    <svg
      aria-hidden="true"
      className="plumb-logo"
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
    >
      <rect x="1" y="1" width="26" height="26" rx="6" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
      <path d="M5 8h18M9 8v4m10-4v4m-7-2h4m-2 0v7l-2 4 2 2 2-2-2-4" fill="none" stroke="var(--accent-primary)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
