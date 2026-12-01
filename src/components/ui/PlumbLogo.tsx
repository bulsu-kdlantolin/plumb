interface PlumbLogoProps {
  size?: number
}

/** The Folded Plan mark: an open brief with a clear route to its handoff point. */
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
      <path d="M7.5 5h8.1l4.9 4.9v13.6H7.5z" fill="none" stroke="var(--text-on-accent)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M15.6 5v4.9h4.9M10 12.2h6.8M10 15.2h5M10 18.2h3.4M16.8 16.8v4m-1.4-1.4 1.4 1.4 1.4-1.4" fill="none" stroke="var(--text-on-accent)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
