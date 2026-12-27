import { Moon, Sun } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'

export type ThemeMode = 'dark' | 'light'

interface ThemeToggleProps {
  theme: ThemeMode
  onToggle: (origin: { x: number; y: number }) => void
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const { t } = useTranslation()
  const isDark = theme === 'dark'

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    onToggle({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isDark ? t('theme.toLight') : t('theme.toDark')}
      title={isDark ? t('theme.toLight') : t('theme.toDark')}
      className="input-well relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/80 text-muted-foreground transition-colors outline-none hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.95]"
    >
      <Sun
        aria-hidden="true"
        className={`absolute size-4 text-warning transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isDark
            ? 'rotate-0 scale-100 opacity-100'
            : '-rotate-90 scale-50 opacity-0'
        }`}
      />
      <Moon
        aria-hidden="true"
        className={`absolute size-4 text-primary transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isDark
            ? 'rotate-90 scale-50 opacity-0'
            : 'rotate-0 scale-100 opacity-100'
        }`}
      />
    </button>
  )
}
