interface BrandMarkProps {
  className?: string
}

export function BrandGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10.1 3.2c0-.66.71-1.07 1.28-.74l4.45 2.56c.57.33.57 1.15 0 1.48l-4.45 2.56c-.57.33-1.28-.08-1.28-.74V3.2Z"
        fill="currentColor"
      />
      <path
        d="M3.75 11.4c2.85-.45 5.62.45 8.25 2.35 2.63-1.9 5.4-2.8 8.25-2.35v7.35c-2.85-.45-5.62.35-8.25 2.15-2.63-1.8-5.4-2.6-8.25-2.15V11.4Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 13.75v7.15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BrandMark({ className = 'brand__mark' }: BrandMarkProps) {
  return (
    <span className={className} aria-hidden="true">
      <BrandGlyph />
    </span>
  )
}
