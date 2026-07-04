export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-canvas-soft border border-canvas-border flex items-center justify-center">
          <Icon size={18} className="text-ink-faint" />
        </div>
      )}
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="text-xs text-ink-muted mt-1 max-w-xs">{description}</p>}
      </div>
      {action}
    </div>
  );
}
