import { useId } from 'react'

/** Gradient slash mark, the same shape as the favicon. */
export default function Logo({ size = 24 }: { size?: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent-1)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path d="M10 27 L22 5" stroke={`url(#${id})`} strokeWidth="3" strokeLinecap="square" />
      <path d="M6 18 L26 14" stroke={`url(#${id})`} strokeWidth="1.5" strokeLinecap="square" opacity="0.6" />
    </svg>
  )
}
