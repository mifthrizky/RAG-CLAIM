import { AlertCircle, ArrowUp, Loader2, RefreshCw } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ClaimFormErrors, ClaimFormValues, Lang } from '@/types/claim'

interface ComplaintComposerProps {
  values: ClaimFormValues
  errors: ClaimFormErrors
  lang: Lang
  isLoading: boolean
  isDirtyAfterResult: boolean
  onChange: (patch: Partial<ClaimFormValues>) => void
  onTriggerSubmit: () => void
}

function formatOdometerChip(raw: string, lang: Lang): string | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) {
    return null
  }
  const num = Number.parseInt(trimmed, 10)
  return `${new Intl.NumberFormat(lang === 'id' ? 'id-ID' : 'en-US').format(num)} km`
}

export function ComplaintComposer({
  values,
  errors,
  lang,
  isLoading,
  isDirtyAfterResult,
  onChange,
  onTriggerSubmit,
}: ComplaintComposerProps) {
  const { t } = useTranslation()
  const trimmedLen = values.complaint.trim().length
  const odometerLabel = formatOdometerChip(values.odometerKm, lang)

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !isLoading) {
      event.preventDefault()
      onTriggerSubmit()
    }
  }

  return (
    <div className="shrink-0 border-t border-border/70 bg-background/85 px-4 py-3.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto w-full max-w-[720px] space-y-2">
        {/* Attached vehicle context micro-strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-muted-foreground">
            <span className="rounded border border-ring/35 bg-ring/10 px-1.5 py-0.5 font-semibold text-ring uppercase">
              {t(`form.categories.${values.category}`)}
            </span>
            <span className="rounded border border-border/65 bg-card/70 px-1.5 py-0.5 text-foreground/85">
              {odometerLabel ?? t('form.specNoOdo')}
            </span>
            {values.purchaseDate !== '' ? (
              <span className="hidden rounded border border-border/60 bg-card/55 px-1.5 py-0.5 sm:inline-block">
                {values.purchaseDate}
              </span>
            ) : (
              <span className="hidden rounded border border-border/45 bg-background/50 px-1.5 py-0.5 text-muted-foreground/75 sm:inline-block">
                {t('form.specNoDate')}
              </span>
            )}
            {values.neverServiced && (
              <span className="rounded border border-border/60 bg-card/55 px-1.5 py-0.5">
                {t('form.specNoService')}
              </span>
            )}
            {values.hasModification && (
              <span className="rounded border border-warning/45 bg-warning/12 px-1.5 py-0.5 text-warning">
                {t('form.specModified')}
              </span>
            )}
          </div>

          {isDirtyAfterResult && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 font-medium text-warning"
            >
              <RefreshCw className="size-3 shrink-0" aria-hidden="true" />
              <span>{t('form.dirtyNotice')}</span>
            </span>
          )}
        </div>

        {/* Elevated RAG Prompt Dock */}
        <div
          className={`dock-surface overflow-hidden rounded-xl border transition-all focus-within:border-ring/85 ${
            errors.complaint ? 'border-destructive/75' : 'border-border/85'
          }`}
        >
          <Label htmlFor="complaint" className="sr-only">
            {t('form.complaint')}
          </Label>
          <Textarea
            id="complaint"
            rows={2}
            placeholder={t('form.complaintPlaceholder')}
            value={values.complaint}
            disabled={isLoading}
            aria-invalid={Boolean(errors.complaint)}
            aria-describedby={errors.complaint ? 'complaint-error' : undefined}
            onKeyDown={handleKeyDown}
            onChange={(e) => onChange({ complaint: e.target.value })}
            className="thin-scrollbar max-h-32 min-h-[58px] resize-none border-0 bg-transparent px-3.5 pt-3 pb-1 text-sm leading-relaxed text-foreground shadow-none placeholder:text-muted-foreground/45 focus-visible:ring-0 dark:bg-transparent"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-1 pb-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  trimmedLen > 1000
                    ? 'text-destructive'
                    : trimmedLen >= 10
                      ? 'text-ring'
                      : 'text-muted-foreground'
                }`}
              >
                {t('form.charCount', { count: trimmedLen, max: 1000 })}
              </span>
              <span className="hidden font-mono text-[10px] text-muted-foreground/70 sm:inline">
                {t('form.shortcutHint')}
              </span>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={isLoading}
              className="cta-illuminated h-8 gap-1.5 rounded-lg border-0 px-4 text-xs font-semibold text-primary-foreground transition-all active:scale-[0.98]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  <span>{t('form.submitting')}</span>
                </>
              ) : (
                <>
                  <span>{t('form.submit')}</span>
                  <ArrowUp className="size-3.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </div>

        {errors.complaint && (
          <p
            id="complaint-error"
            className="flex items-start gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{t(errors.complaint)}</span>
          </p>
        )}
      </div>
    </div>
  )
}
