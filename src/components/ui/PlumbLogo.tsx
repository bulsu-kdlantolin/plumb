interface PlumbLogoProps {
  size?: number
}

/** The Axis mark: a measured line held between a drafting bar and a plumb bob. */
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
      <rect width="28" height="28" rx="7" fill="var(--accent-primary)" />
      <path d="M14 5v11m-7-7h14m-7 7-4 5h8z" fill="none" stroke="var(--text-on-accent)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="14" cy="22" r="1.2" fill="var(--text-on-accent)" />
    </svg>
  )
}
