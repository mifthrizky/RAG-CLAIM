interface BrandMarkProps {
  size?: number
  className?: string
}

/**
 * RAG-Claim brand mark: clean Swiss open-waist geometric "R"
 * centered with exact optical symmetry inside a cobalt squircle badge.
 */
export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id="rag-mark-sheen"
          x1="16"
          y1="1"
          x2="16"
          y2="31"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--primary)" />
      <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#rag-mark-sheen)" />
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7.5"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
      />
      {/* Open-waist Swiss geometric R */}
      <path
        d="M10.5 22.75V9.25H16.8A4.05 4.05 0 0 1 16.8 17.35H15.2"
        stroke="#FFFFFF"
        strokeWidth="2.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.8 17.35L21.5 22.75"
        stroke="#FFFFFF"
        strokeWidth="2.85"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface BrandLogoProps {
  title: string
  subtitle: string
  mockBadge?: string | null
}

export function BrandLogo({ title, subtitle, mockBadge }: BrandLogoProps) {
  const [prefix, suffix] = title.includes('-')
    ? title.split('-', 2)
    : [title, '']

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark size={28} />
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="flex shrink-0 items-baseline text-[15px] leading-none tracking-[-0.03em]">
          <span className="font-bold text-foreground">{prefix}</span>
          {suffix !== '' && (
            <>
              <span className="mx-[1px] font-medium text-muted-foreground">-</span>
              <span className="font-semibold tracking-[-0.015em] text-foreground/85">
                {suffix}
              </span>
            </>
          )}
        </h1>
        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-border sm:inline-block"
        />
        <span className="hidden truncate text-xs text-muted-foreground sm:inline">
          {subtitle}
        </span>
        {mockBadge && (
          <span className="rounded border border-warning/45 bg-warning/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-warning">
            {mockBadge}
          </span>
        )}
      </div>
    </div>
  )
}
