import { AlertTriangle, Flame, Fuel, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { SafetyWarningCode } from '@/types/claim'

interface SafetyBannerProps {
  warnings: SafetyWarningCode[]
}

function WarningIcon({ code }: { code: SafetyWarningCode }) {
  switch (code) {
    case 'BRAKE':
      return <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
    case 'FUEL_LEAK':
      return <Fuel className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
    case 'ELECTRICAL_BURN':
      return <Flame className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
  }
}

export function SafetyBanner({ warnings }: SafetyBannerProps) {
  const { t } = useTranslation()

  if (warnings.length === 0) {
    return null
  }

  return (
    <div
      role="alert"
      className="relative overflow-hidden rounded-lg border border-destructive/55 bg-destructive/10 py-3 pr-4 pl-4 text-foreground"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-destructive"
      />
      <div className="flex items-start gap-2.5 pl-1">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h2 className="text-xs font-bold tracking-wide text-destructive uppercase">
              {t('safety.heading')}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t('safety.subheading')}
            </p>
          </div>
          <ul className="divide-y divide-destructive/20 border-t border-destructive/25 pt-1.5">
            {warnings.map((code) => (
              <li
                key={code}
                className="flex items-start gap-2 py-1.5 text-sm leading-relaxed first:pt-0.5 last:pb-0"
              >
                <WarningIcon code={code} />
                <span className="min-w-0 break-words text-pretty text-foreground/95">
                  {t(`safety.${code}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
