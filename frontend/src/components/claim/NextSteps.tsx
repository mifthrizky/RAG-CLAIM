import { useTranslation } from 'react-i18next'

interface NextStepsProps {
  steps: string[]
}

export function NextSteps({ steps }: NextStepsProps) {
  const { t } = useTranslation()

  if (steps.length === 0) {
    return null
  }

  return (
    <section
      aria-label={t('nextSteps.heading')}
      className="space-y-2.5 border-t border-border/55 pt-4"
    >
      <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {t('nextSteps.heading')}
      </h3>
      <ol className="divide-y divide-border/45">
        {steps.map((step, index) => (
          <li
            key={`${index}-${step.slice(0, 24)}`}
            className="flex items-start gap-3 py-2 text-sm leading-relaxed first:pt-0.5 last:pb-0"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ring"
            >
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="min-w-0 max-w-[65ch] break-words text-pretty text-foreground/90">
              {step}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
