import {
  AlertCircle,
  CheckCircle2,
  Info,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getClauseColor } from '@/components/claim/clauseColors'
import type { ClaimCheckData, ClaimStatus, Lang } from '@/types/claim'

interface StatusCardProps {
  data: ClaimCheckData
  submittedComplaint: string
  currentLang: Lang
  submittedLang: Lang
  highlightedClauseIndex: number | null
  onHighlightClause: (index: number | null) => void
  onSelectClause: (index: number) => void
}

interface StatusVisual {
  borderClass: string
  tintClass: string
  textClass: string
  stripeClass: string
}

const STATUS_VISUALS: Record<ClaimStatus, StatusVisual> = {
  LIKELY_COVERED: {
    borderClass: 'border-success/40',
    tintClass: 'bg-success/[0.07]',
    textClass: 'text-success',
    stripeClass: 'bg-success',
  },
  LIKELY_NOT_COVERED: {
    borderClass: 'border-destructive/40',
    tintClass: 'bg-destructive/[0.07]',
    textClass: 'text-destructive',
    stripeClass: 'bg-destructive',
  },
  NEEDS_CHECK: {
    borderClass: 'border-warning/40',
    tintClass: 'bg-warning/[0.08]',
    textClass: 'text-warning',
    stripeClass: 'bg-warning',
  },
}

function StatusIcon({ status }: { status: ClaimStatus }) {
  switch (status) {
    case 'LIKELY_COVERED':
      return <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
    case 'LIKELY_NOT_COVERED':
      return <XCircle className="size-5 shrink-0 text-destructive" aria-hidden="true" />
    case 'NEEDS_CHECK':
      return <AlertCircle className="size-5 shrink-0 text-warning" aria-hidden="true" />
  }
}

export function StatusCard({
  data,
  submittedComplaint,
  currentLang,
  submittedLang,
  highlightedClauseIndex,
  onHighlightClause,
  onSelectClause,
}: StatusCardProps) {
  const { t } = useTranslation()
  const visual = STATUS_VISUALS[data.status]

  const bodyText =
    data.corrected && data.correction_reason !== null
      ? t(`correction.${data.correction_reason}`)
      : (data.explanation ?? '')

  const showLanguageMismatch =
    !data.corrected &&
    submittedLang !== currentLang &&
    (Boolean(data.explanation) || data.next_steps.length > 0)

  return (
    <article className="space-y-4">
      {/* Perplexity-style RAG query header (not a chat bubble) */}
      <div className="border-b border-border/55 pb-3">
        <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {t('status.queryEyebrow')}
        </p>
        <p className="mt-1 break-words text-base font-semibold leading-snug tracking-tight text-foreground text-pretty">
          <span className="mr-0.5 text-warning/85" aria-hidden="true">“</span>
          {submittedComplaint}
          <span className="ml-0.5 text-warning/85" aria-hidden="true">”</span>
        </p>
      </div>

      {/* Prominent verdict strip */}
      <div
        className={`panel-elevation relative overflow-hidden rounded-lg border px-4 py-3.5 ${visual.borderClass} ${visual.tintClass}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 w-1 ${visual.stripeClass}`}
        />
        <div className="flex flex-wrap items-start justify-between gap-2 pl-1">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5">
              <StatusIcon status={data.status} />
            </div>
            <div className="min-w-0">
              <h2
                className={`text-lg font-bold leading-tight tracking-tight sm:text-xl ${visual.textClass}`}
              >
                {t(`status.${data.status}`)}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('status.preliminaryNote')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-border bg-background/75 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
              {data.component !== null
                ? t(`components.${data.component}`)
                : t('status.componentUnidentified')}
            </span>
            {data.corrected && (
              <span className="rounded border border-ring/45 bg-ring/12 px-2 py-0.5 font-mono text-[11px] font-medium text-ring">
                {t('status.correctedBadge')}
              </span>
            )}
          </div>
        </div>
      </div>

      {showLanguageMismatch && (
        <div className="flex items-start gap-2 rounded-md border border-ring/30 bg-ring/8 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-ring" aria-hidden="true" />
          <span>
            {t('status.languageMismatch', {
              submittedLang: t(`status.langName.${submittedLang}`),
            })}
          </span>
        </div>
      )}

      {/* Grounded explanation + inline numbered citation chips */}
      {bodyText !== '' && (
        <div className="space-y-3">
          <p className="max-w-[65ch] break-words text-sm leading-relaxed text-foreground/95 text-pretty">
            {bodyText}
          </p>

          {data.clauses.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t('status.citationsLabel')}
              </span>
              {data.clauses.map((clause, index) => {
                const color = getClauseColor(index)
                const isHighlighted = highlightedClauseIndex === index

                return (
                  <button
                    key={`${clause.code}-${index}`}
                    type="button"
                    onMouseEnter={() => onHighlightClause(index)}
                    onMouseLeave={() => onHighlightClause(null)}
                    onFocus={() => onHighlightClause(index)}
                    onBlur={() => onHighlightClause(null)}
                    onClick={() => onSelectClause(index)}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] ${
                      isHighlighted
                        ? `border-ring bg-accent text-foreground ring-2 ${color.ring}`
                        : `${color.badgeBg} ${color.badgeBorder} ${color.badgeText} hover:brightness-115`
                    }`}
                  >
                    <span>[{index + 1}]</span>
                    <span>{clause.code}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
