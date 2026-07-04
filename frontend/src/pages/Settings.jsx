import { useAuthStore } from '../store/authStore';

export default function Settings() {
  const { user } = useAuthStore();
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-lg font-semibold text-ink">Settings</h1>
        <p className="text-sm text-ink-muted mt-0.5">Manage your account preferences</p>
      </div>
      <div className="panel p-5 space-y-4">
        <div>
          <label className="label">Name</label>
          <input className="input" value={user?.name || ''} disabled />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" value={user?.email || ''} disabled />
        </div>
        <p className="text-xs text-ink-faint">Profile editing is not yet implemented in this build.</p>
      </div>
    </div>
  );
}
