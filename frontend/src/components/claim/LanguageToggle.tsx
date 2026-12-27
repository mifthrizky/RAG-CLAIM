import { useTranslation } from 'react-i18next'
import type { Lang } from '@/types/claim'

interface LanguageToggleProps {
  lang: Lang
  onChange: (nextLang: Lang) => void
}

const LANGUAGES: readonly Lang[] = ['id', 'en']

export function LanguageToggle({ lang, onChange }: LanguageToggleProps) {
  const { t } = useTranslation()

  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className="input-well inline-flex shrink-0 items-center rounded-md border border-border/80 p-0.5"
    >
      {LANGUAGES.map((code) => {
        const isActive = lang === code
        return (
          <button
            key={code}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(code)}
            className={`rounded-[4px] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] ${
              isActive
                ? 'cta-illuminated text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t(`language.${code}`)}
          </button>
        )
      })}
    </div>
  )
}
