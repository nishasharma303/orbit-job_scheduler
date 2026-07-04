const STYLES = {
  QUEUED: 'bg-ink-faint/10 text-ink-muted',
  SCHEDULED: 'bg-accent/10 text-accent',
  CLAIMED: 'bg-warning/10 text-warning',
  RUNNING: 'bg-warning/10 text-warning',
  COMPLETED: 'bg-success/10 text-success',
  FAILED: 'bg-danger/10 text-danger',
  RETRY: 'bg-warning/10 text-warning',
  DEAD_LETTER: 'bg-danger/15 text-danger',
  CANCELLED: 'bg-ink-faint/10 text-ink-faint',
  RUNNING_QUEUE: 'bg-success/10 text-success',
  PAUSED: 'bg-warning/10 text-warning',
  ONLINE: 'bg-success/10 text-success',
  OFFLINE: 'bg-danger/10 text-danger',
};

const DOTS = {
  COMPLETED: 'bg-success',
  ONLINE: 'bg-success',
  RUNNING: 'bg-warning',
  CLAIMED: 'bg-warning',
  RETRY: 'bg-warning',
  PAUSED: 'bg-warning',
  FAILED: 'bg-danger',
  DEAD_LETTER: 'bg-danger',
  OFFLINE: 'bg-danger',
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || 'bg-ink-faint/10 text-ink-muted';
  const dot = DOTS[status] || 'bg-ink-faint';
  return (
    <span className={`badge ${style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status?.replace('_', ' ')}
    </span>
  );
}
