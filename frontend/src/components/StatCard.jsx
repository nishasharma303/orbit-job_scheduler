export default function StatCard({ label, value, icon: Icon, trend, accent = 'default' }) {
  const accentColor = {
    default: 'text-ink',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    accent: 'text-accent',
  }[accent];

  return (
    <div className="panel p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-ink-muted uppercase tracking-wide">{label}</span>
        {Icon && <Icon size={16} className="text-ink-faint" />}
      </div>
      <div className="flex items-end justify-between">
        <span className={`text-2xl font-semibold tabular-nums ${accentColor}`}>{value}</span>
        {trend && <span className="text-xs text-ink-faint">{trend}</span>}
      </div>
    </div>
  );
}
