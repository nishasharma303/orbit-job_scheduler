export default function Loader({ label = 'Loading' }) {
  return (
    <div className="flex items-center gap-2 text-ink-muted text-sm py-10 justify-center">
      <span className="h-3.5 w-3.5 rounded-full border-2 border-ink-faint border-t-accent animate-spin" />
      {label}...
    </div>
  );
}
