import { useEffect, useMemo, useState } from 'react';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import {
  Activity, CheckCircle2, XCircle, Clock3, RotateCcw, Skull, Flame,
} from 'lucide-react';
import api from '../api/axios';
import Loader from '../components/Loader';

// ---- Theme tokens (kept identical to the rest of the app) ----------------
const COLORS = {
  COMPLETED: '#3ecf8e',
  FAILED: '#f2545b',
  RUNNING: '#f5a623',
  QUEUED: '#66666f',
  RETRY: '#5b8cff',
  DEAD_LETTER: '#a83246',
};
const BG_PANEL = '#17171a';
const BG_GRID = '#26262b';
const TEXT_MUTED = '#66666f';

const TOOLTIP_STYLE = {
  background: BG_PANEL,
  border: `1px solid ${BG_GRID}`,
  borderRadius: 8,
  fontSize: 12,
  padding: '8px 12px',
};

// ---- Small helpers ---------------------------------------------------------
function formatDuration(ms) {
  if (ms == null) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

function formatHourLabel(iso) {
  return iso?.slice(11, 16) ?? '';
}

// ---- Demo fallback data ----------------------------------------------------
// Used ONLY when the real API returns nothing (e.g. a fresh project with no
// job history yet), purely so the dashboard isn't blank. Real data always
// wins the moment it's available — this never overrides live values.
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
  completed: 842,
  failed: 57,
  running: 12,
  queued: 34,
  retry: 19,
  deadLetter: 6,
};

function KpiCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="panel p-4 flex items-start gap-3">
      <div
        className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${accent}1a`, color: accent }}
      >
        <Icon size={18} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-ink-muted truncate">{label}</p>
        <p className="text-xl font-semibold text-ink leading-tight mt-0.5">{value}</p>
        {sub && <p className="text-[11px] text-ink-muted mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

export default function Analytics() {
  const [metrics, setMetrics] = useState(null);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [m, s] = await Promise.all([
          api.get('/metrics/overview'),
          api.get('/metrics/jobs-per-hour'),
        ]);
        const liveMetrics = m.data.data;
        const liveSeries = s.data.data ?? [];

        // Nothing real to show yet (fresh project / no jobs run) — fall back
        // to demo data purely for display. Backend calls and their real
        // responses above are untouched.
        const metricsAreEmpty = !liveMetrics
          || Object.values(liveMetrics).every((v) => !v);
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
      } catch (err) {
        setError(err?.message ?? 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ---- Derived data (computed once metrics/series are in) -----------------
  const stats = useMemo(() => {
    if (!metrics) return null;
    const completed = metrics.completed ?? 0;
    const failed = metrics.failed ?? 0;
    const running = metrics.running ?? 0;
    const queued = metrics.queued ?? 0;
    const retry = metrics.retry ?? 0;
    const deadLetter = metrics.deadLetter ?? 0;
    const total = completed + failed + running + queued + retry + deadLetter;
    const resolved = completed + failed + deadLetter;
    const successRate = resolved > 0 ? (completed / resolved) * 100 : 0;
    const retryRate = total > 0 ? (retry / total) * 100 : 0;
    return { completed, failed, running, queued, retry, deadLetter, total, successRate, retryRate };
  }, [metrics]);

  const pieData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'COMPLETED', value: stats.completed },
      { name: 'FAILED', value: stats.failed },
      { name: 'RUNNING', value: stats.running },
      { name: 'QUEUED', value: stats.queued },
      { name: 'RETRY', value: stats.retry },
      { name: 'DEAD_LETTER', value: stats.deadLetter },
    ].filter((d) => d.value > 0);
  }, [stats]);

  // Success-rate-per-hour, derived purely from the series already fetched
  const successTrend = useMemo(
    () => series.map((s) => {
      const resolved = (s.completed ?? 0) + (s.failed ?? 0);
      return {
        hour: s.hour,
        rate: resolved > 0 ? Math.round((s.completed / resolved) * 1000) / 10 : null,
      };
    }),
    [series],
  );

  // Busiest hours, derived from the same series
  const busiestHours = useMemo(
    () => [...series]
      .map((s) => ({ hour: s.hour, total: (s.completed ?? 0) + (s.failed ?? 0) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
      .sort((a, b) => a.hour.localeCompare(b.hour)),
    [series],
  );

  const peakHour = busiestHours.length
    ? busiestHours.reduce((a, b) => (b.total > a.total ? b : a))
    : null;

  if (loading) return <Loader label="Loading analytics" />;

  if (error) {
    return (
      <div className="panel p-6 text-center">
        <p className="text-sm font-semibold text-ink">Couldn't load analytics</p>
        <p className="text-xs text-ink-muted mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Analytics</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Throughput, retry trends, and execution performance
          </p>
        </div>
        {isDemo && (
          <span
            className="text-[11px] font-medium px-2.5 py-1 rounded-full"
            style={{ background: `${COLORS.RUNNING}1a`, color: COLORS.RUNNING }}
            title="No job history yet — showing sample data so you can preview the dashboard"
          >
            Demo data
          </span>
        )}
      </div>

      {/* ---- KPI row ---- */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard
          icon={Activity}
          label="Total jobs"
          value={stats.total.toLocaleString()}
          sub="all statuses"
          accent="#8b8b96"
        />
        <KpiCard
          icon={CheckCircle2}
          label="Success rate"
          value={`${stats.successRate.toFixed(1)}%`}
          sub={`${stats.completed.toLocaleString()} completed`}
          accent={COLORS.COMPLETED}
        />
        <KpiCard
          icon={XCircle}
          label="Failed"
          value={stats.failed.toLocaleString()}
          sub={stats.total > 0 ? `${((stats.failed / stats.total) * 100).toFixed(1)}% of total` : undefined}
          accent={COLORS.FAILED}
        />
        <KpiCard
          icon={Clock3}
          label="Running now"
          value={stats.running.toLocaleString()}
          sub={`${stats.queued.toLocaleString()} queued`}
          accent={COLORS.RUNNING}
        />
        <KpiCard
          icon={RotateCcw}
          label="Retry rate"
          value={`${stats.retryRate.toFixed(1)}%`}
          sub={`${stats.retry.toLocaleString()} in retry`}
          accent={COLORS.RETRY}
        />
        <KpiCard
          icon={Skull}
          label="Dead letter"
          value={stats.deadLetter.toLocaleString()}
          sub="permanent failures"
          accent={COLORS.DEAD_LETTER}
        />
      </div>

      {/* ---- Throughput + status distribution ---- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="panel p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-ink">Throughput by hour</h3>
            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS.COMPLETED }} />
                Completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS.FAILED }} />
                Failed
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.COMPLETED} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={COLORS.COMPLETED} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="fillFailed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.FAILED} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={COLORS.FAILED} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={BG_GRID} vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 11, fill: TEXT_MUTED }}
                tickFormatter={formatHourLabel}
              />
              <YAxis tick={{ fontSize: 11, fill: TEXT_MUTED }} allowDecimals={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={formatHourLabel}
              />
              <Area
                type="monotone"
                dataKey="completed"
                stroke={COLORS.COMPLETED}
                fill="url(#fillCompleted)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="failed"
                stroke={COLORS.FAILED}
                fill="url(#fillFailed)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-ink mb-4">Job status distribution</h3>
          <div className="relative">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                  stroke="none"
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold text-ink">{stats.total.toLocaleString()}</span>
              <span className="text-[11px] text-ink-muted">total jobs</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 mt-3">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs text-ink-muted">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ background: COLORS[d.name] }} />
                  {d.name}
                </span>
                <span className="text-ink font-medium ml-2">
                  {stats.total > 0 ? `${((d.value / stats.total) * 100).toFixed(0)}%` : d.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---- Success-rate trend + busiest hours ---- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-ink mb-4">Success rate trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={successTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={BG_GRID} vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 11, fill: TEXT_MUTED }}
                tickFormatter={formatHourLabel}
              />
              <YAxis
                tick={{ fontSize: 11, fill: TEXT_MUTED }}
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={formatHourLabel}
                formatter={(v) => [`${v}%`, 'Success rate']}
              />
              <Line
                type="monotone"
                dataKey="rate"
                stroke={COLORS.COMPLETED}
                strokeWidth={2}
                dot={{ r: 3, fill: COLORS.COMPLETED, strokeWidth: 0 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-ink">Busiest hours</h3>
            {peakHour && (
              <span className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                <Flame size={13} style={{ color: COLORS.RUNNING }} />
                Peak {formatHourLabel(peakHour.hour)} · {peakHour.total} jobs
              </span>
            )}
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={busiestHours} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={BG_GRID} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: TEXT_MUTED }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="hour"
                tick={{ fontSize: 11, fill: TEXT_MUTED }}
                tickFormatter={formatHourLabel}
                width={48}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={formatHourLabel}
                formatter={(v) => [v, 'Jobs']}
              />
              <Bar dataKey="total" fill="#5b8cff" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}