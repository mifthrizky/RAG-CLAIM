import {
  BatteryCharging,
  Calendar,
  CheckCircle2,
  Cog,
  Gauge,
  HelpCircle,
  Hexagon,
  Info,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  ComponentType,
  ComponentWarranty,
  Lang,
  ServiceState,
  WarrantyState,
} from '@/types/claim'

interface WarrantyTimelineProps {
  warranty: Record<ComponentType, ComponentWarranty>
  matchedComponent: ComponentType | null
  checkedOn: string
  serviceState: ServiceState
  odometerKm: number
  purchaseDate: string | null
  lang: Lang
}

const COMPONENT_ORDER: readonly ComponentType[] = [
  'engine',
  'electrical',
  'frame',
  'battery',
]

const COMPONENT_META: Record<
  ComponentType,
  {
    months: number
    hoverBorder: string
    iconBg: string
    iconText: string
  }
> = {
  engine: {
    months: 36,
    hoverBorder: 'hover:border-chart-1/45',
    iconBg: 'bg-chart-1/12 border-chart-1/30',
    iconText: 'text-chart-1',
  },
  electrical: {
    months: 24,
    hoverBorder: 'hover:border-chart-2/45',
    iconBg: 'bg-chart-2/12 border-chart-2/30',
    iconText: 'text-chart-2',
  },
  frame: {
    months: 12,
    hoverBorder: 'hover:border-chart-4/45',
    iconBg: 'bg-chart-4/12 border-chart-4/30',
    iconText: 'text-chart-4',
  },
  battery: {
    months: 6,
    hoverBorder: 'hover:border-chart-5/45',
    iconBg: 'bg-chart-5/12 border-chart-5/30',
    iconText: 'text-chart-5',
  },
}

function ComponentIcon({
  component,
  className = 'size-4',
}: {
  component: ComponentType
  className?: string
}) {
  switch (component) {
    case 'engine':
      return <Cog className={className} aria-hidden="true" />
    case 'electrical':
      return <Zap className={className} aria-hidden="true" />
    case 'frame':
      return <Hexagon className={className} aria-hidden="true" />
    case 'battery':
      return <BatteryCharging className={className} aria-hidden="true" />
  }
}

function parseIsoUtcMs(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function subtractMonthsClamped(isoDate: string, monthsToSub: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const zeroBased = month - 1 - monthsToSub
  const targetYear = year + Math.floor(zeroBased / 12)
  const targetMonthIndex = ((zeroBased % 12) + 12) % 12
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonthIndex + 1, 0),
  ).getUTCDate()
  const clampedDay = Math.min(day, lastDay)
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
}

function formatIsoDate(isoDate: string, lang: Lang): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt)
}

function formatNumber(num: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'id' ? 'id-ID' : 'en-US').format(num)
}

function computeAgePercent(
  component: ComponentType,
  expiresOn: string,
  checkedOn: string,
  purchaseDate: string | null,
): number {
  const startIso =
    purchaseDate ??
    subtractMonthsClamped(expiresOn, COMPONENT_META[component].months)
  const startMs = parseIsoUtcMs(startIso)
  const endMs = parseIsoUtcMs(expiresOn)
  const checkedMs = parseIsoUtcMs(checkedOn)
  const totalMs = Math.max(86_400_000, endMs - startMs)
  const elapsedMs = checkedMs - startMs
  return Math.max(0, Math.min(100, Math.round((elapsedMs / totalMs) * 100)))
}

function computeRemainingDays(expiresOn: string, checkedOn: string): number {
  return Math.round((parseIsoUtcMs(expiresOn) - parseIsoUtcMs(checkedOn)) / 86_400_000)
}

function WarrantyStatePill({ state }: { state: WarrantyState }) {
  const { t } = useTranslation()

  if (state === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-success/35 bg-success/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-success">
        <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
        <span>{t('timeline.warrantyState.ACTIVE')}</span>
      </span>
    )
  }

  if (state === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-destructive/35 bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-destructive">
        <XCircle className="size-3 shrink-0" aria-hidden="true" />
        <span>{t('timeline.warrantyState.EXPIRED')}</span>
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
      <HelpCircle className="size-3 shrink-0" aria-hidden="true" />
      <span>{t('timeline.warrantyState.UNKNOWN')}</span>
    </span>
  )
}

function ServiceStatusTag({ state }: { state: ServiceState }) {
  const { t } = useTranslation()

  if (state === 'OK') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-success/40 bg-success/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-success">
        <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
        <span>{t('timeline.serviceState.OK')}</span>
      </span>
    )
  }

  if (state === 'OVERDUE') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-destructive/45 bg-destructive/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-destructive">
        <XCircle className="size-3 shrink-0" aria-hidden="true" />
        <span>{t('timeline.serviceState.OVERDUE')}</span>
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
      <HelpCircle className="size-3 shrink-0" aria-hidden="true" />
      <span>{t('timeline.serviceState.UNKNOWN')}</span>
    </span>
  )
}

interface DualRingGaugeProps {
  kmPercent: number
  kmExceeded: boolean
  agePercent: number | null
  ageExpired: boolean
  size?: number
}

function DualRingGauge({
  kmPercent,
  kmExceeded,
  agePercent,
  ageExpired,
  size = 64,
}: DualRingGaugeProps) {
  const outerR = 25
  const innerR = 17.5
  const outerCirc = 2 * Math.PI * outerR
  const innerCirc = 2 * Math.PI * innerR

  const clampedKm = Math.max(0, Math.min(100, kmPercent))
  const visibleKm = clampedKm === 0 ? 0 : Math.max(clampedKm, 3)
  const outerOffset = outerCirc * (1 - visibleKm / 100)

  const clampedAge = agePercent === null ? 0 : Math.max(0, Math.min(100, agePercent))
  const visibleAge = clampedAge === 0 ? 0 : Math.max(clampedAge, 3)
  const innerOffset = innerCirc * (1 - visibleAge / 100)

  const centerPct =
    agePercent !== null ? Math.max(clampedKm, clampedAge) : clampedKm
  const isCritical = kmExceeded || ageExpired

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className="-rotate-90"
      >
        {/* Outer KM track */}
        <circle
          cx="32"
          cy="32"
          r={outerR}
          fill="none"
          stroke="var(--track-bg)"
          strokeWidth="4.5"
        />
        {/* Outer KM arc */}
        {visibleKm > 0 && (
          <circle
            cx="32"
            cy="32"
            r={outerR}
            fill="none"
            stroke={kmExceeded ? 'var(--destructive)' : 'var(--success)'}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={outerCirc}
            strokeDashoffset={outerOffset}
            className="transition-[stroke-dashoffset] duration-300"
          />
        )}

        {/* Inner Age track / arc */}
        {agePercent === null ? (
          <circle
            cx="32"
            cy="32"
            r={innerR}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeOpacity="0.35"
            strokeWidth="3.2"
            strokeDasharray="3 3"
          />
        ) : (
          <>
            <circle
              cx="32"
              cy="32"
              r={innerR}
              fill="none"
              stroke="var(--track-bg)"
              strokeWidth="3.2"
            />
            {visibleAge > 0 && (
              <circle
                cx="32"
                cy="32"
                r={innerR}
                fill="none"
                stroke={ageExpired ? 'var(--destructive)' : 'var(--success)'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray={innerCirc}
                strokeDashoffset={innerOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            )}
          </>
        )}
      </svg>

      <span
        className={`absolute font-mono text-[11px] font-bold tabular-nums ${
          isCritical ? 'text-destructive' : 'text-foreground'
        }`}
      >
        {centerPct}%
      </span>
    </div>
  )
}

function ScaleTicks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex justify-between px-px"
    >
      <span className="h-full w-px bg-card/65" />
      <span className="h-full w-px bg-card/45" />
      <span className="h-full w-px bg-card/65" />
      <span className="h-full w-px bg-card/45" />
      <span className="h-full w-px bg-card/65" />
    </div>
  )
}

interface DiagnosticTileProps {
  component: ComponentType
  info: ComponentWarranty
  checkedOn: string
  odometerKm: number
  purchaseDate: string | null
  lang: Lang
}

function DiagnosticTile({
  component,
  info,
  checkedOn,
  odometerKm,
  purchaseDate,
  lang,
}: DiagnosticTileProps) {
  const { t } = useTranslation()
  const meta = COMPONENT_META[component]

  const ageUnknown = info.expires_on === null
  const ageExpired = info.expires_on !== null && checkedOn > info.expires_on
  const agePercent =
    info.expires_on !== null
      ? computeAgePercent(component, info.expires_on, checkedOn, purchaseDate)
      : null

  const kmExceeded = odometerKm > info.km_limit
  const kmPercent = Math.max(
    0,
    Math.min(100, Math.round((odometerKm / info.km_limit) * 100)),
  )
  const kmDelta = info.km_limit - odometerKm

  let ageSubtext = ''
  if (!ageUnknown && !ageExpired && info.expires_on !== null) {
    const daysLeft = computeRemainingDays(info.expires_on, checkedOn)
    if (daysLeft === 0) {
      ageSubtext = t('timeline.lastDay')
    } else if (daysLeft >= 60) {
      ageSubtext = t('timeline.remainingMonths', {
        count: Math.round(daysLeft / 30),
      })
    } else {
      ageSubtext = t('timeline.remainingDays', { count: daysLeft })
    }
  }

  return (
    <div
      className={`panel-elevation overflow-hidden rounded-lg border border-border/75 bg-card transition-colors ${meta.hoverBorder}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/50 bg-muted/45 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-md border ${meta.iconBg} ${meta.iconText}`}
          >
            <ComponentIcon component={component} className="size-3.5" />
          </span>
          <span className="truncate text-sm font-semibold tracking-tight text-foreground">
            {t(`components.${component}`)}
          </span>
        </div>
        <WarrantyStatePill state={info.state} />
      </div>

      <div className="flex items-center gap-3.5 p-3.5">
        <DualRingGauge
          kmPercent={kmPercent}
          kmExceeded={kmExceeded}
          agePercent={agePercent}
          ageExpired={ageExpired}
          size={62}
        />

        <div className="min-w-0 flex-1 space-y-2">
          {/* KM metric */}
          <div className="space-y-0.5">
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-medium text-muted-foreground">
                {t('timeline.kmLabel')}
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  kmExceeded ? 'text-destructive' : 'text-foreground'
                }`}
              >
                {formatNumber(odometerKm, lang)} / {formatNumber(info.km_limit, lang)}
              </span>
            </div>
            <p
              className={`font-mono text-[10px] tabular-nums ${
                kmExceeded ? 'text-destructive' : 'text-success'
              }`}
            >
              {kmExceeded
                ? t('timeline.overByKm', {
                    over: formatNumber(Math.abs(kmDelta), lang),
                  })
                : t('timeline.remainingKm', {
                    remaining: formatNumber(kmDelta, lang),
                  })}
            </p>
          </div>

          {/* Age metric */}
          <div className="space-y-0.5 border-t border-border/50 pt-1.5">
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-medium text-muted-foreground">
                {t('timeline.ageLabel')}
              </span>
              <span
                className={`truncate font-mono font-medium tabular-nums ${
                  ageUnknown
                    ? 'text-muted-foreground'
                    : ageExpired
                      ? 'text-destructive'
                      : 'text-foreground'
                }`}
              >
                {ageUnknown
                  ? t('timeline.unknownAgeShort')
                  : formatIsoDate(info.expires_on ?? '', lang)}
              </span>
            </div>
            {ageSubtext !== '' && (
              <p className="font-mono text-[10px] tabular-nums text-success">
                {ageSubtext}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

interface HeroComponentPanelProps {
  component: ComponentType
  info: ComponentWarranty
  checkedOn: string
  odometerKm: number
  purchaseDate: string | null
  lang: Lang
}

function HeroComponentPanel({
  component,
  info,
  checkedOn,
  odometerKm,
  purchaseDate,
  lang,
}: HeroComponentPanelProps) {
  const { t } = useTranslation()
  const meta = COMPONENT_META[component]

  const ageUnknown = info.expires_on === null
  const ageExpired = info.expires_on !== null && checkedOn > info.expires_on
  const agePercent =
    info.expires_on !== null
      ? computeAgePercent(component, info.expires_on, checkedOn, purchaseDate)
      : null

  const kmExceeded = odometerKm > info.km_limit
  const kmPercent = Math.max(
    0,
    Math.min(100, Math.round((odometerKm / info.km_limit) * 100)),
  )
  const kmDelta = info.km_limit - odometerKm

  return (
    <div
      className={`panel-elevation overflow-hidden rounded-lg border border-border/80 bg-card transition-colors ${meta.hoverBorder}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 bg-muted/45 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`flex size-6.5 shrink-0 items-center justify-center rounded-md border ${meta.iconBg} ${meta.iconText}`}
          >
            <ComponentIcon component={component} className="size-3.5" />
          </span>
          <span className="text-sm font-bold tracking-tight text-foreground">
            {t(`components.${component}`)}
          </span>
        </div>
        <WarrantyStatePill state={info.state} />
      </div>

      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 sm:flex-col sm:gap-1">
          <DualRingGauge
            kmPercent={kmPercent}
            kmExceeded={kmExceeded}
            agePercent={agePercent}
            ageExpired={ageExpired}
            size={74}
          />
          <span className="font-mono text-[10px] text-muted-foreground sm:text-center">
            {t('timeline.ringLegend')}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          {/* Age horizontal limit bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t('timeline.ageLabel')}</span>
              </span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  ageUnknown
                    ? 'text-muted-foreground'
                    : ageExpired
                      ? 'font-semibold text-destructive'
                      : 'font-medium text-foreground'
                }`}
              >
                {ageUnknown
                  ? t('timeline.unknownAgeHint')
                  : ageExpired
                    ? t('timeline.expiredOn', {
                        date: formatIsoDate(info.expires_on ?? '', lang),
                      })
                    : t('timeline.expiresOn', {
                        date: formatIsoDate(info.expires_on ?? '', lang),
                      })}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={`${t(`components.${component}`)} ${t('timeline.ageLabel')}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={agePercent ?? undefined}
              className={`relative h-2.5 w-full overflow-hidden rounded-[4px] ${
                ageUnknown
                  ? 'unknown-stripe-bar border border-dashed border-muted-foreground/45'
                  : 'bg-[var(--track-bg)]'
              }`}
            >
              {agePercent !== null && (
                <>
                  <div
                    className={`h-full transition-all duration-300 ${
                      ageExpired ? 'bg-destructive' : 'bg-success'
                    }`}
                    style={{ width: `${Math.max(agePercent, 2)}%` }}
                  />
                  <ScaleTicks />
                </>
              )}
            </div>
            {ageUnknown && (
              <p className="text-[11px] text-muted-foreground">
                {t('timeline.unknownAge')}
              </p>
            )}
          </div>

          {/* KM horizontal limit bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <Gauge className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t('timeline.kmLabel')}</span>
              </span>
              <div className="flex items-baseline gap-2 font-mono text-[11px] tabular-nums">
                <span
                  className={
                    kmExceeded
                      ? 'font-semibold text-destructive'
                      : 'font-medium text-foreground'
                  }
                >
                  {formatNumber(odometerKm, lang)} / {formatNumber(info.km_limit, lang)} km
                </span>
                <span
                  className={`text-[10px] ${
                    kmExceeded ? 'text-destructive' : 'text-success'
                  }`}
                >
                  {kmExceeded
                    ? t('timeline.overByKm', {
                        over: formatNumber(Math.abs(kmDelta), lang),
                      })
                    : t('timeline.remainingKm', {
                        remaining: formatNumber(kmDelta, lang),
                      })}
                </span>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label={`${t(`components.${component}`)} ${t('timeline.kmLabel')}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={kmPercent}
              className="relative h-2.5 w-full overflow-hidden rounded-[4px] bg-[var(--track-bg)]"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  kmExceeded ? 'bg-destructive' : 'bg-success'
                }`}
                style={{
                  width: `${Math.max(kmPercent, odometerKm > 0 ? 2 : 0)}%`,
                }}
              />
              <ScaleTicks />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function WarrantyTimeline({
  warranty,
  matchedComponent,
  checkedOn,
  serviceState,
  odometerKm,
  purchaseDate,
  lang,
}: WarrantyTimelineProps) {
  const { t } = useTranslation()

  const otherComponents = matchedComponent
    ? COMPONENT_ORDER.filter((comp) => comp !== matchedComponent)
    : []

  const allAgeUnknown =
    matchedComponent === null &&
    COMPONENT_ORDER.every((comp) => warranty[comp].expires_on === null)

  return (
    <section
      aria-label={t('timeline.heading')}
      className="space-y-3 border-t border-border/55 pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {t('timeline.heading')}
        </h3>
        <div className="flex items-center gap-3 font-mono text-[10px] tabular-nums text-muted-foreground">
          {matchedComponent === null && <span>{t('timeline.ringLegend')}</span>}
          <span>{t('timeline.checkedOn', { date: formatIsoDate(checkedOn, lang) })}</span>
        </div>
      </div>

      {matchedComponent !== null ? (
        <HeroComponentPanel
          component={matchedComponent}
          info={warranty[matchedComponent]}
          checkedOn={checkedOn}
          odometerKm={odometerKm}
          purchaseDate={purchaseDate}
          lang={lang}
        />
      ) : (
        <div className="space-y-2.5">
          {allAgeUnknown && (
            <div className="flex items-start gap-2 rounded-md border border-border/75 bg-muted/55 px-3 py-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0 text-ring" aria-hidden="true" />
              <span>{t('timeline.unknownAgeBanner')}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {COMPONENT_ORDER.map((comp) => (
              <DiagnosticTile
                key={comp}
                component={comp}
                info={warranty[comp]}
                checkedOn={checkedOn}
                odometerKm={odometerKm}
                purchaseDate={purchaseDate}
                lang={lang}
              />
            ))}
          </div>
        </div>
      )}

      {/* Periodic service telemetry strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/75 bg-card/75 px-3.5 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Wrench className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>{t('timeline.serviceLabel')}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            {serviceState === 'UNKNOWN'
              ? t('timeline.unknownServiceHint')
              : t('timeline.serviceRuleNote')}
          </span>
        </div>
        <ServiceStatusTag state={serviceState} />
      </div>

      {/* Compact 3-tile summary for remaining components when one component is matched */}
      {otherComponents.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {otherComponents.map((comp) => {
            const item = warranty[comp]
            const meta = COMPONENT_META[comp]
            const kmPct = Math.min(100, Math.round((odometerKm / item.km_limit) * 100))
            const agePct =
              item.expires_on !== null
                ? computeAgePercent(comp, item.expires_on, checkedOn, purchaseDate)
                : null
            return (
              <div
                key={comp}
                className="flex items-center gap-2.5 rounded-lg border border-border/65 bg-card/55 px-2.5 py-2"
              >
                <DualRingGauge
                  kmPercent={kmPct}
                  kmExceeded={odometerKm > item.km_limit}
                  agePercent={agePct}
                  ageExpired={item.expires_on !== null && checkedOn > item.expires_on}
                  size={40}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className={meta.iconText}>
                      <ComponentIcon component={comp} className="size-3" />
                    </span>
                    <span className="truncate text-xs font-semibold text-foreground">
                      {t(`components.${comp}`)}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[10px] tabular-nums text-muted-foreground">
                    {item.expires_on !== null
                      ? formatIsoDate(item.expires_on, lang)
                      : t('timeline.unknownAgeShort')}
                  </div>
                  <div className="font-mono text-[10px] tabular-nums text-muted-foreground">
                    {formatNumber(item.km_limit, lang)} km
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
