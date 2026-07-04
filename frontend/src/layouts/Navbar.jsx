import { LogOut, Wifi } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <header className="h-14 border-b border-canvas-border flex items-center justify-between px-6 sticky top-0 bg-canvas/80 backdrop-blur z-10">
      <div className="flex items-center gap-2 text-xs text-ink-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
        Live
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-xs font-medium text-ink">{user?.name}</p>
          <p className="text-[11px] text-ink-faint">{user?.email}</p>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="btn-ghost !px-2 !py-2"
          title="Log out"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
