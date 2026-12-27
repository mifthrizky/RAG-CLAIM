import { AlertCircle, BatteryCharging, Cog, Hexagon, Wrench, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type {
  Category,
  ClaimFormErrors,
  ClaimFormValues,
  ComponentType,
} from '@/types/claim'

interface ClaimFormProps {
  values: ClaimFormValues
  errors: ClaimFormErrors
  todayIso: string
  isLoading: boolean
  onChange: (patch: Partial<ClaimFormValues>) => void
}

const CATEGORIES: readonly Category[] = ['matic', 'bebek', 'sport']

const LIMIT_SPECS: ReadonlyArray<{
  component: ComponentType
  months: number
  kmLabel: string
  ratioPercent: number
  accentText: string
  barClass: string
}> = [
  {
    component: 'engine',
    months: 36,
    kmLabel: '36.000 km',
    ratioPercent: 100,
    accentText: 'text-chart-1',
    barClass: 'bg-chart-1',
  },
  {
    component: 'electrical',
    months: 24,
    kmLabel: '24.000 km',
    ratioPercent: 67,
    accentText: 'text-chart-2',
    barClass: 'bg-chart-2',
  },
  {
    component: 'frame',
    months: 12,
    kmLabel: '12.000 km',
    ratioPercent: 33,
    accentText: 'text-chart-4',
    barClass: 'bg-chart-4',
  },
  {
    component: 'battery',
    months: 6,
    kmLabel: '6.000 km',
    ratioPercent: 17,
    accentText: 'text-chart-5',
    barClass: 'bg-chart-5',
  },
]

function SpecComponentIcon({ component }: { component: ComponentType }) {
  switch (component) {
    case 'engine':
      return <Cog className="size-3.5 shrink-0" aria-hidden="true" />
    case 'electrical':
      return <Zap className="size-3.5 shrink-0" aria-hidden="true" />
    case 'frame':
      return <Hexagon className="size-3.5 shrink-0" aria-hidden="true" />
    case 'battery':
      return <BatteryCharging className="size-3.5 shrink-0" aria-hidden="true" />
  }
}

function formatKmPreview(raw: string, locale: string): string | null {
  const trimmed = raw.trim()
  if (trimmed === '' || !/^\d+$/.test(trimmed)) {
    return null
  }
  const value = Number.parseInt(trimmed, 10)
  if (!Number.isSafeInteger(value) || value > 999_999) {
    return null
  }
  return `${new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(value)} km`
}

export function ClaimForm({
  values,
  errors,
  todayIso,
  isLoading,
  onChange,
}: ClaimFormProps) {
  const { t, i18n } = useTranslation()
  const monthUnit = i18n.language === 'en' ? 'mo' : 'bln'
  const odometerPreview = formatKmPreview(values.odometerKm, i18n.language)
  const serviceKmPreview = formatKmPreview(values.lastServiceKm, i18n.language)

  return (
    <div className="flex flex-col gap-5">
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/55 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="h-3 w-[2px] rounded-full bg-ring" aria-hidden="true" />
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-foreground/85 uppercase">
              {t('form.heading')}
            </h2>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-warning/85">
            {todayIso}
          </span>
        </div>

        {/* Category */}
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-muted-foreground">
            {t('form.category')}
          </legend>
          <div
            role="radiogroup"
            aria-label={t('form.category')}
            className="input-well grid grid-cols-3 gap-1.5 rounded-lg border border-border/75 p-1"
          >
            {CATEGORIES.map((cat) => {
              const selected = values.category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isLoading}
                  onClick={() => onChange({ category: cat })}
                  className={`h-8 rounded-md text-center text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-50 ${
                    selected
                      ? 'cta-illuminated text-primary-foreground'
                      : 'text-muted-foreground hover:bg-card/85 hover:text-foreground'
                  }`}
                >
                  {t(`form.categories.${cat}`)}
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* Purchase date + Odometer side-by-side */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label
              htmlFor="purchase-date"
              className="text-xs font-medium text-muted-foreground"
            >
              {t('form.purchaseDate')}
            </Label>
            <Input
              id="purchase-date"
              type="date"
              max={todayIso}
              value={values.purchaseDate}
              disabled={isLoading}
              aria-invalid={Boolean(errors.purchaseDate)}
              aria-describedby={
                errors.purchaseDate
                  ? 'purchase-date-error'
                  : 'purchase-date-hint'
              }
              onChange={(e) => onChange({ purchaseDate: e.target.value })}
              className="input-well h-9 border-border/75 font-mono text-xs tabular-nums text-foreground placeholder:text-muted-foreground/40 hover:border-border"
            />
            {errors.purchaseDate ? (
              <p
                id="purchase-date-error"
                className="flex items-start gap-1 text-[11px] leading-snug text-destructive"
              >
                <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                <span>{t(errors.purchaseDate)}</span>
              </p>
            ) : (
              <p
                id="purchase-date-hint"
                className="text-[11px] text-muted-foreground/75"
              >
                {t('form.purchaseDateOptional')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <Label
                htmlFor="odometer-km"
                className="text-xs font-medium text-muted-foreground"
              >
                {t('form.odometerKm')}
              </Label>
              {odometerPreview && (
                <span className="font-mono text-[10px] tabular-nums text-ring">
                  {odometerPreview}
                </span>
              )}
            </div>
            <Input
              id="odometer-km"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={t('form.odometerPlaceholder')}
              value={values.odometerKm}
              disabled={isLoading}
              aria-invalid={Boolean(errors.odometerKm)}
              aria-describedby={
                errors.odometerKm ? 'odometer-km-error' : undefined
              }
              onChange={(e) => onChange({ odometerKm: e.target.value })}
              className="input-well h-9 border-border/75 font-mono text-xs tabular-nums text-foreground placeholder:text-muted-foreground/40 hover:border-border"
            />
            {errors.odometerKm && (
              <p
                id="odometer-km-error"
                className="flex items-start gap-1 text-[11px] leading-snug text-destructive"
              >
                <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                <span>{t(errors.odometerKm)}</span>
              </p>
            )}
          </div>
        </div>

        {/* Last service (hairline section, no heavy box-in-box) */}
        <div className="space-y-2.5 border-t border-border/55 pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="block text-xs font-medium text-muted-foreground">
                {t('form.lastServiceSection')}
              </span>
              <span className="block text-[10px] text-muted-foreground/75">
                {t('form.lastServiceHint')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Checkbox
                id="never-serviced"
                checked={values.neverServiced}
                disabled={isLoading}
                onCheckedChange={(checked) =>
                  onChange({ neverServiced: checked === true })
                }
              />
              <Label
                htmlFor="never-serviced"
                className="cursor-pointer text-xs font-normal text-foreground/90"
              >
                {t('form.neverServiced')}
              </Label>
            </div>
          </div>

          {!values.neverServiced && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label
                  htmlFor="last-service-date"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  {t('form.lastServiceDate')}
                </Label>
                <Input
                  id="last-service-date"
                  type="date"
                  max={todayIso}
                  value={values.lastServiceDate}
                  disabled={isLoading}
                  aria-invalid={Boolean(errors.lastServiceDate)}
                  aria-describedby={
                    errors.lastServiceDate
                      ? 'last-service-date-error'
                      : undefined
                  }
                  onChange={(e) =>
                    onChange({ lastServiceDate: e.target.value })
                  }
                  className="input-well h-9 border-border/75 font-mono text-xs tabular-nums text-foreground placeholder:text-muted-foreground/40 hover:border-border"
                />
                {errors.lastServiceDate && (
                  <p
                    id="last-service-date-error"
                    className="flex items-start gap-1 text-[11px] leading-snug text-destructive"
                  >
                    <AlertCircle
                      className="mt-0.5 size-3 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t(errors.lastServiceDate)}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <Label
                    htmlFor="last-service-km"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    {t('form.lastServiceKm')}
                  </Label>
                  {serviceKmPreview && (
                    <span className="font-mono text-[10px] tabular-nums text-ring">
                      {serviceKmPreview}
                    </span>
                  )}
                </div>
                <Input
                  id="last-service-km"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t('form.lastServiceKmPlaceholder')}
                  value={values.lastServiceKm}
                  disabled={isLoading}
                  aria-invalid={Boolean(errors.lastServiceKm)}
                  aria-describedby={
                    errors.lastServiceKm ? 'last-service-km-error' : undefined
                  }
                  onChange={(e) => onChange({ lastServiceKm: e.target.value })}
                  className="input-well h-9 border-border/75 font-mono text-xs tabular-nums text-foreground placeholder:text-muted-foreground/40 hover:border-border"
                />
                {errors.lastServiceKm && (
                  <p
                    id="last-service-km-error"
                    className="flex items-start gap-1 text-[11px] leading-snug text-destructive"
                  >
                    <AlertCircle
                      className="mt-0.5 size-3 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t(errors.lastServiceKm)}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modification */}
        <div className="space-y-2 border-t border-border/55 pt-3.5">
          <div className="flex items-center gap-2">
            <Checkbox
              id="has-modification"
              checked={values.hasModification}
              disabled={isLoading}
              onCheckedChange={(checked) =>
                onChange({ hasModification: checked === true })
              }
            />
            <Label
              htmlFor="has-modification"
              className="cursor-pointer text-xs font-medium text-foreground"
            >
              {t('form.hasModification')}
            </Label>
          </div>

          {values.hasModification && (
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="modification-note"
                  className="text-[11px] text-muted-foreground"
                >
                  {t('form.modificationNote')}
                </Label>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {t('form.charCount', {
                    count: values.modificationNote.length,
                    max: 300,
                  })}
                </span>
              </div>
              <Input
                id="modification-note"
                type="text"
                maxLength={320}
                placeholder={t('form.modificationNotePlaceholder')}
                value={values.modificationNote}
                disabled={isLoading}
                aria-invalid={Boolean(errors.modificationNote)}
                aria-describedby={
                  errors.modificationNote
                    ? 'modification-note-error'
                    : undefined
                }
                onChange={(e) => onChange({ modificationNote: e.target.value })}
                className="input-well h-9 border-border/75 text-xs text-foreground placeholder:text-muted-foreground/40 hover:border-border"
              />
              {errors.modificationNote && (
                <p
                  id="modification-note-error"
                  className="flex items-start gap-1 text-[11px] leading-snug text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t(errors.modificationNote)}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Precision 4-row warranty limit reference ledger */}
      <div className="hidden border-t border-border/55 pt-4 lg:block">
        <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-muted-foreground/85 uppercase">
          {t('form.specReferenceTitle')}
        </p>
        <div className="divide-y divide-border/45 rounded-lg border border-border/65 bg-[var(--surface-recessed)]/85">
          {LIMIT_SPECS.map((spec) => (
            <div
              key={spec.component}
              className="flex items-center justify-between gap-2 px-2.5 py-2"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <span className={spec.accentText}>
                  <SpecComponentIcon component={spec.component} />
                </span>
                <span className="truncate text-xs font-medium text-foreground">
                  {t(`components.${spec.component}`)}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-2.5">
                <span className="font-mono text-[11px] whitespace-nowrap tabular-nums text-muted-foreground">
                  {String(spec.months).padStart(2, '0')} {monthUnit} / {spec.kmLabel}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-10 overflow-hidden rounded-[2px] bg-[var(--track-bg)]"
                >
                  <span
                    className={`block h-full rounded-[2px] ${spec.barClass}`}
                    style={{ width: `${spec.ratioPercent}%` }}
                  />
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-border/50 bg-[var(--surface-recessed)]/55 px-2.5 py-2 text-[11px] leading-snug text-muted-foreground">
          <Wrench className="mt-0.5 size-3 shrink-0 text-ring/85" aria-hidden="true" />
          <span>{t('timeline.serviceRuleNote')}</span>
        </div>
      </div>
    </div>
  )
}
