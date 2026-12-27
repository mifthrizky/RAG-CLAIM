import { AlertCircle, BookOpen, Gauge, Info, RotateCcw, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { checkClaim, IS_MOCK_API } from '@/api/claimClient'
import { BrandLogo } from '@/components/claim/BrandLogo'
import { ClaimForm } from '@/components/claim/ClaimForm'
import { ClauseList } from '@/components/claim/ClauseList'
import { ComplaintComposer } from '@/components/claim/ComplaintComposer'
import { HowToUseModal } from '@/components/claim/HowToUseModal'
import { LanguageToggle } from '@/components/claim/LanguageToggle'
import { NextSteps } from '@/components/claim/NextSteps'
import { SafetyBanner } from '@/components/claim/SafetyBanner'
import { StatusCard } from '@/components/claim/StatusCard'
import { ThemeToggle } from '@/components/claim/ThemeToggle'
import type { ThemeMode } from '@/components/claim/ThemeToggle'
import { WarrantyTimeline } from '@/components/claim/WarrantyTimeline'
import { Button } from '@/components/ui/button'
import { getJakartaTodayIso, validateClaimForm } from '@/lib/validation'
import type {
  ClaimFormErrors,
  ClaimFormField,
  ClaimFormValues,
  ClaimRequestState,
  Lang,
} from '@/types/claim'

const INITIAL_FORM_VALUES: ClaimFormValues = {
  category: 'matic',
  purchaseDate: '',
  odometerKm: '',
  neverServiced: false,
  lastServiceDate: '',
  lastServiceKm: '',
  hasModification: false,
  modificationNote: '',
  complaint: '',
}

const FIELD_INPUT_IDS: Record<ClaimFormField, string> = {
  category: 'purchase-date',
  purchaseDate: 'purchase-date',
  odometerKm: 'odometer-km',
  lastServiceDate: 'last-service-date',
  lastServiceKm: 'last-service-km',
  modificationNote: 'modification-note',
  complaint: 'complaint',
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const GUIDE_SEEN_KEY = 'rag-claim-guide-seen'

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'dark'
  }
  const saved = window.localStorage.getItem('rag-claim-theme')
  return saved === 'light' ? 'light' : 'dark'
}

function getInitialGuideOpen(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  return window.localStorage.getItem(GUIDE_SEEN_KEY) !== '1'
}

const CALIBRATION_TICKS = Array.from({ length: 25 }, (_, index) => {
  const deg = -165 + index * 10
  const rad = (deg * Math.PI) / 180
  const isMajor = index % 4 === 0
  const rInner = isMajor ? 114 : 120
  const rOuter = 128
  return {
    deg,
    isMajor,
    x1: 180 + Math.cos(rad) * rInner,
    y1: 180 + Math.sin(rad) * rInner,
    x2: 180 + Math.cos(rad) * rOuter,
    y2: 180 + Math.sin(rad) * rOuter,
  }
})

function CalibrationWatermark() {
  return (
    <div
      aria-hidden="true"
      className="watermark-fade-mask pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 360 360"
        fill="none"
        className="absolute -top-16 -right-16 size-[340px] text-foreground opacity-[0.065] sm:size-[400px] dark:opacity-[0.09]"
      >
        {/* Outer fine dotted telemetry ring */}
        <circle
          cx="180"
          cy="180"
          r="152"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 7"
        />
        {/* Primary calibration circle */}
        <circle
          cx="180"
          cy="180"
          r="128"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        {/* Inner reference circle */}
        <circle
          cx="180"
          cy="180"
          r="84"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeDasharray="4 6"
          strokeOpacity="0.6"
        />
        {/* Subtle 45-degree technical crosshairs matching the brand bevel */}
        <line
          x1="72"
          y1="72"
          x2="288"
          y2="288"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
        <line
          x1="288"
          y1="72"
          x2="72"
          y2="288"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
        {/* Tachometer calibration ticks */}
        {CALIBRATION_TICKS.map((tick) => (
          <line
            key={tick.deg}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.deg === -45 ? 'var(--warning)' : 'currentColor'}
            strokeWidth={tick.isMajor ? '1.6' : '0.9'}
            strokeOpacity={tick.deg === -45 ? '0.95' : tick.isMajor ? '0.85' : '0.5'}
            strokeLinecap="round"
          />
        ))}
        {/* Subtle cyan active sweep arc */}
        <path
          d="M 65 212 A 120 120 0 0 1 264 95"
          stroke="var(--ring)"
          strokeWidth="2.2"
          strokeOpacity="0.7"
          strokeLinecap="round"
        />
        {/* Center calibration hub */}
        <circle cx="180" cy="180" r="14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
        <path d="M180 176L184 180L180 184L176 180Z" fill="var(--warning)" fillOpacity="0.85" />
      </svg>
    </div>
  )
}

export function App() {
  const { t, i18n } = useTranslation()
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(getInitialGuideOpen)
  const [lang, setLang] = useState<Lang>('id')
  const [formValues, setFormValues] =
    useState<ClaimFormValues>(INITIAL_FORM_VALUES)
  const [formErrors, setFormErrors] = useState<ClaimFormErrors>({})
  const [requestState, setRequestState] = useState<ClaimRequestState>({
    status: 'idle',
  })
  const [isDirtyAfterResult, setIsDirtyAfterResult] = useState(false)
  const [highlightedClauseIndex, setHighlightedClauseIndex] = useState<
    number | null
  >(null)
  const [expandedClauseIndices, setExpandedClauseIndices] = useState<
    ReadonlySet<number>
  >(new Set())

  const resultStageRef = useRef<HTMLDivElement | null>(null)
  const todayIso = getJakartaTodayIso()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    window.localStorage.setItem('rag-claim-theme', theme)
  }, [theme])

  function handleThemeToggle(origin: { x: number; y: number }) {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark'

    const applyThemeNow = () => {
      flushSync(() => {
        setTheme(nextTheme)
      })
      document.documentElement.classList.toggle('dark', nextTheme === 'dark')
      window.localStorage.setItem('rag-claim-theme', nextTheme)
    }

    if (
      prefersReducedMotion() ||
      typeof document.startViewTransition !== 'function'
    ) {
      applyThemeNow()
      return
    }

    const endRadius =
      Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y),
      ) + 12

    const transition = document.startViewTransition(() => {
      document.documentElement.classList.add('theme-animating')
      applyThemeNow()
    })

    void transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(16px at ${origin.x}px ${origin.y}px)`,
              `circle(${endRadius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 720,
            easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
      .catch(() => {
        // Ignore aborted transition if toggled rapidly
      })

    void transition.finished.finally(() => {
      document.documentElement.classList.remove('theme-animating')
    })
  }

  function handleCloseGuide() {
    window.localStorage.setItem(GUIDE_SEEN_KEY, '1')
    setIsGuideOpen(false)
  }

  function handleLanguageChange(nextLang: Lang) {
    if (nextLang === lang) {
      return
    }
    setLang(nextLang)
    document.documentElement.lang = nextLang
    void i18n.changeLanguage(nextLang)
  }

  function handleFormChange(patch: Partial<ClaimFormValues>) {
    setFormValues((prev) => ({ ...prev, ...patch }))

    setFormErrors((prev) => {
      if (Object.keys(prev).length === 0) {
        return prev
      }
      const next = { ...prev }
      for (const key of Object.keys(patch)) {
        delete next[key as ClaimFormField]
        if (key === 'neverServiced') {
          delete next.lastServiceDate
          delete next.lastServiceKm
        }
        if (key === 'hasModification') {
          delete next.modificationNote
        }
      }
      return next
    })

    if (requestState.status === 'success' || requestState.status === 'error') {
      setIsDirtyAfterResult(true)
    }
  }

  function scrollResultOnMobileOrTop() {
    if (resultStageRef.current === null) {
      return
    }
    if (window.innerWidth >= 1024) {
      resultStageRef.current.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      })
      return
    }
    resultStageRef.current.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  async function runCheck() {
    const { errors, payload } = validateClaimForm(formValues, lang, todayIso)
    if (payload === null) {
      setFormErrors(errors)
      const firstErrorField = Object.keys(errors)[0] as
        | ClaimFormField
        | undefined
      if (firstErrorField) {
        const el = document.getElementById(FIELD_INPUT_IDS[firstErrorField])
        el?.focus()
      }
      return
    }

    setFormErrors({})
    setIsDirtyAfterResult(false)
    setHighlightedClauseIndex(null)
    setExpandedClauseIndices(new Set())
    setRequestState({ status: 'loading' })

    const response = await checkClaim(payload)

    if (response.error !== null) {
      setRequestState({
        status: 'error',
        error: response.error,
      })
      window.requestAnimationFrame(scrollResultOnMobileOrTop)
      return
    }

    setRequestState({
      status: 'success',
      data: response.data,
      submittedLang: lang,
      submittedComplaint: payload.complaint,
      submittedOdometerKm: payload.odometer_km,
      submittedPurchaseDate: payload.purchase_date,
      submittedHasLastService: payload.last_service !== null,
    })
    window.requestAnimationFrame(scrollResultOnMobileOrTop)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runCheck()
  }

  function handleToggleClause(index: number) {
    setExpandedClauseIndices((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  function handleSelectCitationChip(index: number) {
    setHighlightedClauseIndex(index)
    setExpandedClauseIndices((prev) => {
      const next = new Set(prev)
      next.add(index)
      return next
    })
    const target = document.getElementById(`clause-item-${index}`)
    target?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }

  return (
    <div className="outer-hatch-backdrop relative flex min-h-dvh flex-col text-foreground lg:h-dvh lg:overflow-hidden">
      {/* Subtle fixed film-grain texture */}
      <div
        aria-hidden="true"
        className="rag-grain-overlay pointer-events-none fixed inset-0 z-50"
      />

      {/* Skip link for keyboard accessibility */}
      <a
        href="#result-stage"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        {t('app.skipToResult')}
      </a>

      {/* Razor-thin 1px split-complementary sightline across top edge */}
      <div
        aria-hidden="true"
        className="top-spectrum-hairline h-px w-full shrink-0"
      />

      {/* Unified 1120px framed architectural shell running full height inside hatched gutters */}
      <div className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col bg-background lg:min-h-0 lg:border-x lg:border-border/70">
        {/* Compact 52px architectural header inside the framed shell */}
        <header className="relative shrink-0 border-b border-border/70 bg-background/90 backdrop-blur-md">
          {/* Precision registration crosshairs at the 1120px frame intersections */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[4px] -left-[4px] z-10 hidden size-[7px] items-center justify-center text-border lg:flex"
          >
            <svg viewBox="0 0 7 7" className="size-full" fill="none">
              <path d="M3.5 0V7M0 3.5H7" stroke="currentColor" strokeWidth="1" />
            </svg>
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-[4px] -bottom-[4px] z-10 hidden size-[7px] items-center justify-center text-border lg:flex"
          >
            <svg viewBox="0 0 7 7" className="size-full" fill="none">
              <path d="M3.5 0V7M0 3.5H7" stroke="currentColor" strokeWidth="1" />
            </svg>
          </span>

          <div className="flex h-[52px] items-center justify-between gap-3 px-4 sm:px-6">
            <BrandLogo
              title={t('app.title')}
              subtitle={t('app.subtitle')}
              mockBadge={IS_MOCK_API ? t('app.mockBadge') : null}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                aria-label={t('guide.openButton')}
                title={t('guide.openButton')}
                className="input-well inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border/80 text-muted-foreground transition-colors outline-none hover:border-ring/60 hover:text-ring focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.95]"
              >
                <Info className="size-4" aria-hidden="true" />
              </button>
              <ThemeToggle theme={theme} onToggle={handleThemeToggle} />
              <LanguageToggle lang={lang} onChange={handleLanguageChange} />
            </div>
          </div>
        </header>

        <main className="flex flex-1 flex-col lg:min-h-0">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[360px_minmax(0,1fr)]"
        >
          {/* Left Pane: Compact Vehicle Spec Rail */}
          <aside
            aria-label={t('form.heading')}
            className="thin-scrollbar min-w-0 border-b border-border/60 bg-[var(--surface-rail)]/85 px-4 py-4 sm:px-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0"
          >
            <ClaimForm
              values={formValues}
              errors={formErrors}
              todayIso={todayIso}
              isLoading={requestState.status === 'loading'}
              onChange={handleFormChange}
            />
          </aside>

          {/* Right Pane: RAG Cited-Answer Workspace + Bottom-Docked Composer */}
          <section className="relative flex min-w-0 flex-col lg:min-h-0 lg:overflow-hidden">
            {/* Inner Scrollable RAG Stage (on mobile appears after composer via order) */}
            <div
              id="result-stage"
              ref={resultStageRef}
              aria-live="polite"
              aria-busy={requestState.status === 'loading'}
              className="thin-scrollbar relative order-2 flex-1 px-4 py-5 sm:px-6 lg:order-1 lg:min-h-0 lg:overflow-y-auto"
            >
              {requestState.status === 'idle' && (
                <div className="relative flex h-full min-h-[280px] flex-col justify-center">
                  <div
                    aria-hidden="true"
                    className="rag-blueprint-grid pointer-events-none absolute inset-0"
                  />
                  <CalibrationWatermark />
                  <div className="relative mx-auto w-full max-w-[660px] space-y-6 py-4">
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-warning"
                        />
                        <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-ring uppercase">
                          {t('states.idleEyebrow')}
                        </p>
                      </div>
                      <h2 className="text-2xl font-bold leading-[1.14] tracking-tight text-foreground text-balance sm:text-[30px]">
                        {t('states.idleTitle')}
                      </h2>
                      <p className="max-w-[54ch] text-sm leading-relaxed text-muted-foreground text-pretty">
                        {t('states.idleDescription')} {t('states.idleNote')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 divide-y divide-border/55 border-y border-border/55 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      <div className="space-y-1.5 py-3.5 sm:py-4 sm:pr-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold tracking-wider tabular-nums text-chart-1">
                            {t('states.pipelineStep1Code')}
                          </span>
                          <Gauge className="size-3.5 text-chart-1/75" aria-hidden="true" />
                        </div>
                        <p className="text-[13px] font-semibold text-foreground">
                          {t('states.pipelineStep1Title')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {t('states.pipelineStep1Desc')}
                        </p>
                      </div>
                      <div className="space-y-1.5 py-3.5 sm:px-5 sm:py-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold tracking-wider tabular-nums text-chart-2">
                            {t('states.pipelineStep2Code')}
                          </span>
                          <BookOpen className="size-3.5 text-chart-2/75" aria-hidden="true" />
                        </div>
                        <p className="text-[13px] font-semibold text-foreground">
                          {t('states.pipelineStep2Title')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {t('states.pipelineStep2Desc')}
                        </p>
                      </div>
                      <div className="space-y-1.5 py-3.5 sm:py-4 sm:pl-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold tracking-wider tabular-nums text-warning">
                            {t('states.pipelineStep3Code')}
                          </span>
                          <ShieldCheck className="size-3.5 text-warning/80" aria-hidden="true" />
                        </div>
                        <p className="text-[13px] font-semibold text-foreground">
                          {t('states.pipelineStep3Title')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {t('states.pipelineStep3Desc')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {requestState.status === 'loading' && (
                <div className="mx-auto w-full max-w-[720px] space-y-5 py-2">
                  <div className="space-y-1">
                    <p className="loading-shimmer-text text-base font-semibold tracking-tight">
                      {t('states.loading')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('states.loadingHint')}
                    </p>
                  </div>

                  {/* Layout-matched skeleton placeholders (no percentage bar) */}
                  <div className="space-y-4" aria-hidden="true">
                    <div className="h-20 rounded-lg border border-border/55 bg-card/55 animate-pulse" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-11/12 rounded bg-card/80 animate-pulse" />
                      <div className="h-3.5 w-4/5 rounded bg-card/70 animate-pulse" />
                      <div className="flex gap-2 pt-1">
                        <div className="h-5 w-16 rounded bg-card/70 animate-pulse" />
                        <div className="h-5 w-16 rounded bg-card/70 animate-pulse" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 border-t border-border/45 pt-4 sm:grid-cols-2">
                      <div className="h-14 rounded-lg border border-border/45 bg-card/45 animate-pulse" />
                      <div className="h-14 rounded-lg border border-border/45 bg-card/45 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              {requestState.status === 'error' && (
                <div className="animate-stage-in mx-auto w-full max-w-[720px] space-y-4">
                  {requestState.error.safety_warnings &&
                    requestState.error.safety_warnings.length > 0 && (
                      <SafetyBanner
                        warnings={requestState.error.safety_warnings}
                      />
                    )}
                  <div
                    role="alert"
                    className="space-y-3 rounded-lg border border-destructive/50 bg-card/80 p-4"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="mt-0.5 size-4 shrink-0 text-destructive"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-1">
                        <h2 className="text-sm font-semibold text-destructive">
                          {t('errors.heading')}
                        </h2>
                        <p className="max-w-[60ch] text-sm leading-relaxed text-foreground/90">
                          {t(`errors.${requestState.error.code}`)}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void runCheck()}
                      className="border-border bg-background/70 text-xs font-semibold text-foreground hover:bg-accent active:scale-[0.98]"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      <span>{t('states.retry')}</span>
                    </Button>
                  </div>
                </div>
              )}

              {requestState.status === 'success' && (
                <div className="animate-stage-in mx-auto w-full max-w-[720px] space-y-5 pb-2">
                  <SafetyBanner warnings={requestState.data.safety_warnings} />

                  <StatusCard
                    data={requestState.data}
                    submittedComplaint={requestState.submittedComplaint}
                    currentLang={lang}
                    submittedLang={requestState.submittedLang}
                    highlightedClauseIndex={highlightedClauseIndex}
                    onHighlightClause={setHighlightedClauseIndex}
                    onSelectClause={handleSelectCitationChip}
                  />

                  <WarrantyTimeline
                    warranty={requestState.data.warranty}
                    matchedComponent={requestState.data.component}
                    checkedOn={requestState.data.checked_on}
                    serviceState={requestState.data.service_state}
                    odometerKm={requestState.submittedOdometerKm}
                    purchaseDate={requestState.submittedPurchaseDate}
                    lang={lang}
                  />

                  <NextSteps steps={requestState.data.next_steps} />

                  <ClauseList
                    clauses={requestState.data.clauses}
                    highlightedIndex={highlightedClauseIndex}
                    expandedIndices={expandedClauseIndices}
                    onHighlight={setHighlightedClauseIndex}
                    onToggleExpand={handleToggleClause}
                  />
                </div>
              )}
            </div>

            {/* Bottom-Docked RAG Complaint Composer (on mobile sits above result stage) */}
            <div className="order-1 lg:order-2">
              <ComplaintComposer
                values={formValues}
                errors={formErrors}
                lang={lang}
                isLoading={requestState.status === 'loading'}
                isDirtyAfterResult={isDirtyAfterResult}
                onChange={handleFormChange}
                onTriggerSubmit={() => void runCheck()}
              />
            </div>
          </section>
        </form>
      </main>
      </div>
      {isGuideOpen && <HowToUseModal onClose={handleCloseGuide} />}
    </div>
  )
}

export default App
