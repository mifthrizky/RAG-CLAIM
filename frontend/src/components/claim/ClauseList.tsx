import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getClauseColor } from '@/components/claim/clauseColors'
import type { ClauseItem } from '@/types/claim'

interface ClauseListProps {
  clauses: ClauseItem[]
  highlightedIndex: number | null
  expandedIndices: ReadonlySet<number>
  onHighlight: (index: number | null) => void
  onToggleExpand: (index: number) => void
}

export function ClauseList({
  clauses,
  highlightedIndex,
  expandedIndices,
  onHighlight,
  onToggleExpand,
}: ClauseListProps) {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('clauses.heading')}
      className="space-y-2.5 border-t border-border/55 pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {t('clauses.heading')}
        </h3>
        <span className="rounded border border-border/70 bg-background/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
          {t('clauses.indonesianBadge')}
        </span>
      </div>

      {clauses.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('clauses.empty')}</p>
      ) : (
        <ul className="space-y-1.5">
          {clauses.map((clause, index) => {
            const color = getClauseColor(index)
            const isHighlighted = highlightedIndex === index
            const isExpanded = expandedIndices.has(index)
            const panelId = `clause-panel-${clause.code}-${index}`

            return (
              <li
                key={`${clause.code}-${index}`}
                id={`clause-item-${index}`}
                onMouseEnter={() => onHighlight(index)}
                onMouseLeave={() => onHighlight(null)}
                className={`rounded-lg border transition-all duration-150 ${
                  isHighlighted
                    ? `border-ring bg-accent/65 ring-1 ${color.ring}`
                    : 'border-border/65 bg-card/55 hover:border-border hover:bg-card/85'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  aria-label={
                    isExpanded
                      ? t('clauses.collapse', { code: clause.code })
                      : t('clauses.expand', { code: clause.code })
                  }
                  onFocus={() => onHighlight(index)}
                  onBlur={() => onHighlight(null)}
                  onClick={() => onToggleExpand(index)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded border font-mono text-[11px] font-bold tabular-nums ${color.badgeBg} ${color.badgeBorder} ${color.badgeText}`}
                  >
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-mono text-xs font-semibold text-ring">
                      {clause.code}
                    </span>
                    <span className="break-words text-sm font-medium text-foreground">
                      {clause.title}
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </button>
                {isExpanded && (
                  <div
                    id={panelId}
                    lang="id"
                    className="border-t border-border/55 px-3 py-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <p className="max-w-[65ch] break-words text-pretty">
                      {clause.text}
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
