import { useEffect, useState } from 'react';
import { Server } from 'lucide-react';
import api from '../api/axios';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const formatUptime = (startedAt) => {
  const seconds = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
};

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await api.get('/workers');
    setWorkers(res.data.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const poll = setInterval(load, 10000); // fallback polling every 10s
    return () => clearInterval(poll);
  }, []);

  if (loading) return <Loader label="Loading workers" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-ink">Workers</h1>
        <p className="text-sm text-ink-muted mt-0.5">Live status of worker processes claiming and executing jobs</p>
      </div>

      {workers.length === 0 ? (
        <div className="panel"><EmptyState icon={Server} title="No workers registered" description="Start the worker service to see it appear here." /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((w) => (
            <div key={w.id} className="panel p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                    <Server size={15} className="text-accent" />
                  </div>
                  <p className="text-sm font-medium text-ink truncate">{w.hostname}</p>
                </div>
                <StatusBadge status={w.status} />
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-ink-muted">Current jobs</span><span className="text-ink">{w.currentJobs} / {w.concurrency}</span></div>
                <div className="flex justify-between"><span className="text-ink-muted">Last heartbeat</span><span className="text-ink">{new Date(w.lastSeenAt).toLocaleTimeString()}</span></div>
                <div className="flex justify-between"><span className="text-ink-muted">Uptime</span><span className="text-ink">{formatUptime(w.startedAt)}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
