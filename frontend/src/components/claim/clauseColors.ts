export const CLAUSE_CHART_COLORS = [
  {
    badgeBg: 'bg-chart-1/15',
    badgeBorder: 'border-chart-1/40',
    badgeText: 'text-chart-1',
    ring: 'ring-chart-1/60',
  },
  {
    badgeBg: 'bg-chart-2/15',
    badgeBorder: 'border-chart-2/40',
    badgeText: 'text-chart-2',
    ring: 'ring-chart-2/60',
  },
  {
    badgeBg: 'bg-chart-3/15',
    badgeBorder: 'border-chart-3/40',
    badgeText: 'text-chart-3',
    ring: 'ring-chart-3/60',
  },
  {
    badgeBg: 'bg-chart-4/15',
    badgeBorder: 'border-chart-4/40',
    badgeText: 'text-chart-4',
    ring: 'ring-chart-4/60',
  },
  {
    badgeBg: 'bg-chart-5/15',
    badgeBorder: 'border-chart-5/40',
    badgeText: 'text-chart-5',
    ring: 'ring-chart-5/60',
  },
] as const

export function getClauseColor(index: number) {
  return CLAUSE_CHART_COLORS[index % CLAUSE_CHART_COLORS.length]
}
