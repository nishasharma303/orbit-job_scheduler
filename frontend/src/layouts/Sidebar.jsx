import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Building2, FolderKanban, ListTree, Skull, Server, ScrollText, BarChart3, Settings, Orbit,
} from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/queues', label: 'Queues', icon: ListTree },
  { to: '/dead-letter', label: 'Dead Letter Queue', icon: Skull },
  { to: '/workers', label: 'Workers', icon: Server },
  { to: '/logs', label: 'Logs', icon: ScrollText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 h-screen sticky top-0 border-r border-canvas-border bg-canvas-soft/60 flex flex-col">
      <div className="flex items-center gap-2 px-5 h-14 border-b border-canvas-border">
        <Orbit size={18} className="text-accent" />
        <span className="font-semibold text-sm tracking-tight">Orbit</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-accent-soft text-ink font-medium'
                  : 'text-ink-muted hover:text-ink hover:bg-canvas-panel'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-canvas-border">
        <p className="text-[11px] text-ink-faint">Orbit Scheduler v1.0</p>
      </div>
    </aside>
  );
}
