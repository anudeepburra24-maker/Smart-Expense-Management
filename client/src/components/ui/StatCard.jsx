const ACCENT_MAP = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
};

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'brand',
  trend,
  trendTone = 'neutral',
}) {
  const trendColors = {
    positive: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400',
    negative: 'text-rose-600 bg-rose-50 dark:bg-rose-500/15 dark:text-rose-400',
    neutral: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300',
  };

  return (
    <div className="fintrack-card fintrack-card-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {Icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ACCENT_MAP[accent] || ACCENT_MAP.brand}`}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p className="tabular-nums text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>
      </div>
      {(sublabel || trend) && (
        <div className="mt-2.5 flex items-center gap-2 text-xs">
          {trend && (
            <span className={`rounded-full px-2 py-0.5 font-medium tabular-nums ${trendColors[trendTone]}`}>
              {trend}
            </span>
          )}
          {sublabel && <span className="truncate text-slate-500 dark:text-slate-400">{sublabel}</span>}
        </div>
      )}
    </div>
  );
}
