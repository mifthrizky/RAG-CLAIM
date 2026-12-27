import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BrandMark } from '@/components/claim/BrandLogo'
import { Button } from '@/components/ui/button'

interface HowToUseModalProps {
  onClose: () => void
}

const TOTAL_PAGES = 2

function FlowSchematicSlide1() {
  const { t } = useTranslation()

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-lg border border-border/75 bg-[var(--surface-recessed)] px-4 py-4"
    >
      <div className="rag-blueprint-grid pointer-events-none absolute inset-0 opacity-90" />

      <div className="relative flex flex-col items-stretch justify-between gap-2 sm:flex-row sm:items-center">
        {/* Node 1: Vehicle Spec */}
        <div className="flex flex-1 flex-col gap-1 rounded-md border border-border/80 bg-card/95 px-2.5 py-2">
          <span className="font-mono text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
            01 SPEC
          </span>
          <span className="truncate font-mono text-[11px] font-semibold tabular-nums text-foreground">
            {t('guide.diagram1Spec')}
          </span>
        </div>

        {/* Sleek chevron connector */}
        <span className="hidden size-5 shrink-0 items-center justify-center rounded-full border border-border/75 bg-card text-muted-foreground sm:flex">
          <ChevronRight className="size-3" />
        </span>

        {/* Node 2: Complaint Query */}
        <div className="flex flex-1 flex-col gap-1 rounded-md border border-ring/45 bg-card/95 px-2.5 py-2">
          <span className="font-mono text-[9px] font-semibold tracking-wider text-ring uppercase">
            02 QUERY
          </span>
          <span className="truncate text-[11px] font-medium text-foreground">
            {t('guide.diagram1Query')}
          </span>
        </div>

        {/* Sleek chevron connector */}
        <span className="hidden size-5 shrink-0 items-center justify-center rounded-full border border-border/75 bg-card text-muted-foreground sm:flex">
          <ChevronRight className="size-3" />
        </span>

        {/* Node 3: Grounded Verdict + Citation */}
        <div className="flex flex-1 flex-col gap-1 rounded-md border border-success/45 bg-success/[0.08] px-2.5 py-2">
          <div className="flex items-center gap-1 text-success">
            <CheckCircle2 className="size-3 shrink-0" />
            <span className="truncate text-[11px] font-semibold">
              {t('guide.diagram1Verdict')}
            </span>
          </div>
          <span className="w-fit rounded border border-chart-1/35 bg-chart-1/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-chart-1">
            {t('guide.diagram1Clause')}
          </span>
        </div>
      </div>
    </div>
  )
}

function TelemetrySchematicSlide2() {
  const { t } = useTranslation()

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-lg border border-border/75 bg-[var(--surface-recessed)] px-4 py-3.5"
    >
      <div className="rag-blueprint-grid pointer-events-none absolute inset-0 opacity-90" />

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        {/* Miniature Dual-Ring Telemetry Anatomy */}
        <div className="flex items-center gap-3">
          <div className="relative flex size-14 shrink-0 items-center justify-center">
            <svg width="56" height="56" viewBox="0 0 64 64" className="-rotate-90">
              <circle
                cx="32"
                cy="32"
                r="25"
                fill="none"
                stroke="var(--track-bg)"
                strokeWidth="4.5"
              />
              <circle
                cx="32"
                cy="32"
                r="25"
                fill="none"
                stroke="var(--success)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="157"
                strokeDashoffset="68"
              />
              <circle
                cx="32"
                cy="32"
                r="17.5"
                fill="none"
                stroke="var(--track-bg)"
                strokeWidth="3.2"
              />
              <circle
                cx="32"
                cy="32"
                r="17.5"
                fill="none"
                stroke="var(--ring)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="110"
                strokeDashoffset="44"
              />
            </svg>
            <span className="absolute font-mono text-[10px] font-bold tabular-nums text-foreground">
              56%
            </span>
          </div>

          <div className="space-y-1 font-mono text-[10px]">
            <div className="flex items-center gap-1.5 text-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              <span>{t('guide.diagram2Outer')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-1.5 rounded-full bg-ring" />
              <span>{t('guide.diagram2Inner')}</span>
            </div>
          </div>
        </div>

        {/* Right: Citation + Safety Priority Callout */}
        <div className="flex flex-1 flex-col items-start gap-2 sm:items-end">
          <div className="flex items-center gap-1.5">
            <span className="rounded border border-chart-1/40 bg-chart-1/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-chart-1">
              [1] KG-4.1
            </span>
            <span className="rounded border border-chart-2/40 bg-chart-2/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-chart-2">
              [2] KG-2.1
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded border border-destructive/45 bg-destructive/10 px-2 py-1 text-[11px] font-semibold text-destructive">
            <AlertTriangle className="size-3 shrink-0" />
            <span>{t('guide.diagram2Safety')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HowToUseModal({ onClose }: HowToUseModalProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(0)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight') {
        setPage((prev) => Math.min(TOTAL_PAGES - 1, prev + 1))
      } else if (event.key === 'ArrowLeft') {
        setPage((prev) => Math.max(0, prev - 1))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const isLastPage = page === TOTAL_PAGES - 1

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B18]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-use-title"
        onClick={(event) => event.stopPropagation()}
        className="animate-stage-in panel-elevation relative w-full max-w-[540px] overflow-hidden rounded-xl border border-border bg-card text-foreground"
      >
        {/* Top architectural metadata strip (workshop spec sheet motif) */}
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/35 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <BrandMark size={18} />
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {t('guide.eyebrow')}
            </span>
            <span className="font-mono text-[10px] tabular-nums text-ring">
              {t('guide.pageCounter', { current: page + 1, total: TOTAL_PAGES })}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('guide.close')}
            className="inline-flex size-6 items-center justify-center rounded text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Main Content Canvas (generous breathing room, zero stacked gray boxes) */}
        <div className="space-y-5 px-6 pt-5 pb-6">
          {/* Editorial Title with highlighted product name */}
          <div className="space-y-1">
            <h2
              id="how-to-use-title"
              className="text-xl font-bold tracking-tight text-foreground sm:text-[22px]"
            >
              <span>{t('guide.titlePrefix')} </span>
              <span className="rounded bg-primary/14 px-1.5 py-0.5 text-primary dark:bg-ring/14 dark:text-ring">
                RAG-Claim
              </span>
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('guide.subtitle')}
            </p>
          </div>

          {/* Slide-Specific Live Visual Schematic */}
          <div key={page} className="animate-stage-in space-y-5">
            {page === 0 ? <FlowSchematicSlide1 /> : <TelemetrySchematicSlide2 />}

            {/* Hairline-divided 2-column steps (no repetitive 2018 icon circles/boxes) */}
            {page === 0 ? (
              <div className="grid grid-cols-1 divide-y divide-border/55 border-y border-border/55 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="space-y-1 py-3 sm:py-3.5 sm:pr-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] font-bold tabular-nums text-chart-1">
                      {t('guide.step1Code')}
                    </span>
                    <h3 className="text-[13px] font-semibold text-foreground">
                      {t('guide.step1Title')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('guide.step1Desc')}
                  </p>
                </div>

                <div className="space-y-1 py-3 sm:py-3.5 sm:pl-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] font-bold tabular-nums text-chart-2">
                      {t('guide.step2Code')}
                    </span>
                    <h3 className="text-[13px] font-semibold text-foreground">
                      {t('guide.step2Title')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('guide.step2Desc')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 divide-y divide-border/55 border-y border-border/55 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="space-y-1 py-3 sm:py-3.5 sm:pr-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] font-bold tabular-nums text-chart-4">
                      {t('guide.step3Code')}
                    </span>
                    <h3 className="text-[13px] font-semibold text-foreground">
                      {t('guide.step3Title')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('guide.step3Desc')}
                  </p>
                </div>

                <div className="space-y-1 py-3 sm:py-3.5 sm:pl-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] font-bold tabular-nums text-destructive">
                      {t('guide.step4Code')}
                    </span>
                    <h3 className="text-[13px] font-semibold text-foreground">
                      {t('guide.step4Title')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('guide.step4Desc')}
                  </p>
                </div>
              </div>
            )}

            {/* Grounded single-stripe technical verification note */}
            <div className="relative overflow-hidden rounded-md border border-border/75 bg-[var(--surface-recessed)]/85 py-2.5 pr-3.5 pl-4 text-xs leading-relaxed">
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-[3px] ${
                  page === 0 ? 'bg-warning' : 'bg-ring'
                }`}
              />
              <span
                className={`font-semibold ${
                  page === 0 ? 'text-warning' : 'text-ring'
                }`}
              >
                {page === 0 ? t('guide.note1Label') : t('guide.note2Label')}:{' '}
              </span>
              <span className="text-foreground/90">
                {page === 0 ? t('guide.note1Body') : t('guide.note2Body')}
              </span>
            </div>
          </div>

          {/* Open, airy asymmetric footer (no heavy separated bar) */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div>
              {page > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                  className="h-8 gap-1.5 border-border bg-transparent px-3 text-xs font-medium text-foreground hover:bg-accent"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>{t('guide.back')}</span>
                </Button>
              ) : (
                <div
                  role="tablist"
                  aria-label={t('guide.pagesLabel')}
                  className="flex items-center gap-1.5"
                >
                  {Array.from({ length: TOTAL_PAGES }, (_, idx) => {
                    const active = idx === page
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={t('guide.pageDotLabel', { page: idx + 1 })}
                        onClick={() => setPage(idx)}
                        className={`h-1.5 rounded-full transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active
                            ? 'w-5 bg-primary'
                            : 'w-1.5 bg-border hover:bg-muted-foreground/60'
                        }`}
                      />
                    )
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {page > 0 && (
                <div
                  role="tablist"
                  aria-label={t('guide.pagesLabel')}
                  className="flex items-center gap-1.5"
                >
                  {Array.from({ length: TOTAL_PAGES }, (_, idx) => {
                    const active = idx === page
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={t('guide.pageDotLabel', { page: idx + 1 })}
                        onClick={() => setPage(idx)}
                        className={`h-1.5 rounded-full transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active
                            ? 'w-5 bg-primary'
                            : 'w-1.5 bg-border hover:bg-muted-foreground/60'
                        }`}
                      />
                    )
                  })}
                </div>
              )}

              {isLastPage ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={onClose}
                  className="cta-illuminated h-8 gap-1.5 rounded-lg border-0 px-4 text-xs font-semibold text-primary-foreground active:scale-[0.98]"
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>{t('guide.done')}</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    setPage((prev) => Math.min(TOTAL_PAGES - 1, prev + 1))
                  }
                  className="cta-illuminated h-8 gap-1.5 rounded-lg border-0 px-4 text-xs font-semibold text-primary-foreground active:scale-[0.98]"
                >
                  <span>{t('guide.next')}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
