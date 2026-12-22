export function Card({ children, className = '', padding = 'p-5 sm:p-6', hover = false }) {
  return (
    <div className={`fintrack-card ${hover ? 'fintrack-card-hover' : ''} ${padding} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`mb-5 flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div>
        <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
