import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CheckCircle2, Loader2, XCircle, Server, ListTodo, ListTree } from 'lucide-react';
import api from '../api/axios';
import { getSocket } from '../api/socket';
import StatCard from '../components/StatCard';
import Loader from '../components/Loader';

// ---- Demo fallback data ----------------------------------------------------
// Used ONLY when the live API returns no jobs yet, purely so the dashboard
// isn't blank on a fresh project. Never overrides real data, and the
// sockets/polling below still run exactly as before — the next real update
// replaces this immediately.
function buildDemoSeries() {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const hours = [];
  for (let i = 23; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 60 * 60 * 1000);
    const base = 20 + Math.round(15 * Math.sin(i / 3));
    const completed = Math.max(4, base + Math.round(Math.random() * 8));
    const failed = Math.max(0, Math.round(completed * (0.05 + Math.random() * 0.08)));
    hours.push({ hour: d.toISOString(), completed, failed });
  }
  return hours;
}

const DEMO_METRICS = {
  totalJobs: 968,
  completed: 842,
  running: 12,
  failed: 57,
  workersOnline: 4,
  queueCount: 6,
  successRate: 94,
  averageExecutionTimeMs: 1340,
  retry: 19,
  deadLetter: 6,
};

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const fetchAll = async () => {
    try {
      const [overviewRes, seriesRes] = await Promise.all([
        api.get('/metrics/overview'),
        api.get('/metrics/jobs-per-hour'),
      ]);
      const liveMetrics = overviewRes.data.data;
      const liveSeries = seriesRes.data.data ?? [];

      const metricsAreEmpty = !liveMetrics || !liveMetrics.totalJobs;
      const seriesIsEmpty = liveSeries.length === 0;

      if (metricsAreEmpty && seriesIsEmpty) {
        setMetrics(DEMO_METRICS);
        setSeries(buildDemoSeries());
        setIsDemo(true);
      } else {
        setMetrics(liveMetrics ?? DEMO_METRICS);
        setSeries(seriesIsEmpty ? buildDemoSeries() : liveSeries);
        setIsDemo(seriesIsEmpty);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const socket = getSocket();
    const refresh = () => fetchAll();
    socket.on('job:created', refresh);
    socket.on('job:updated', refresh);
    socket.on('job:batch-created', refresh);

    const poll = setInterval(fetchAll, 10000); // fallback polling
    return () => {
      socket.off('job:created', refresh);
      socket.off('job:updated', refresh);
      socket.off('job:batch-created', refresh);
      clearInterval(poll);
    };
  }, []);

  if (loading) return <Loader label="Loading dashboard" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Dashboard</h1>
          <p className="text-sm text-ink-muted mt-0.5">Real-time overview of your job scheduling platform</p>
        </div>
        {isDemo && (
          <span
            className="text-[11px] font-medium px-2.5 py-1 rounded-full"
            style={{ background: 'rgba(245,166,35,0.1)', color: '#f5a623' }}
            title="No job history yet — showing sample data so you can preview the dashboard"
          >
            Demo data
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Jobs" value={metrics.totalJobs} icon={ListTodo} />
        <StatCard label="Completed" value={metrics.completed} icon={CheckCircle2} accent="success" />
        <StatCard label="Running" value={metrics.running} icon={Loader2} accent="warning" />
        <StatCard label="Failed" value={metrics.failed} icon={XCircle} accent="danger" />
        <StatCard label="Workers Online" value={metrics.workersOnline} icon={Server} accent="accent" />
        <StatCard label="Queues" value={metrics.queueCount} icon={ListTree} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="panel p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-ink mb-4">Jobs per hour (last 24h)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3ecf8e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3ecf8e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="failedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f2545b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f2545b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#26262b" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#66666f' }} tickFormatter={(v) => v.slice(11, 16)} />
              <YAxis tick={{ fontSize: 11, fill: '#66666f' }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#17171a', border: '1px solid #26262b', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="completed" stroke="#3ecf8e" fill="url(#completedGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="failed" stroke="#f2545b" fill="url(#failedGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="panel p-5 flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-ink">Success rate</h3>
          <div className="flex items-center justify-center flex-1">
            <div className="relative h-32 w-32">
              <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#26262b" strokeWidth="3" />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#3ecf8e"
                  strokeWidth="3"
                  strokeDasharray={`${metrics.successRate}, 100`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-semibold text-ink">{metrics.successRate}%</span>
              </div>
            </div>
          </div>
          <div className="flex justify-between text-xs text-ink-muted border-t border-canvas-border pt-3">
            <span>Avg exec time</span>
            <span className="text-ink font-medium">{Math.round(metrics.averageExecutionTimeMs)}ms</span>
          </div>
          <div className="flex justify-between text-xs text-ink-muted">
            <span>Retries</span>
            <span className="text-ink font-medium">{metrics.retry}</span>
          </div>
          <div className="flex justify-between text-xs text-ink-muted">
            <span>Dead lettered</span>
            <span className="text-ink font-medium">{metrics.deadLetter}</span>
          </div>
        </div>
      </div>
    </div>
  );
}