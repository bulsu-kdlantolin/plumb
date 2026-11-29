interface PlumbLogoProps {
  size?: number
}

/** A plumb line aligned to a drafting grid, drawn as a small theme-aware mark. */
export function PlumbLogo({ size = 26 }: PlumbLogoProps) {
  return (
    <svg
      aria-hidden="true"
      className="plumb-logo"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 6h20M16 6v14" />
      <path d="M11 11h10" opacity="0.65" />
      <path d="m12.5 20 3.5 6 3.5-6" />
      <circle cx="16" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="16" cy="26" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}
