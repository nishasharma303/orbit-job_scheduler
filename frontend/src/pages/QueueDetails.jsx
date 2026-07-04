import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowLeft, Layers, Settings2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { getSocket } from '../api/socket';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';

const jobInitial = {
  name: '', type: 'IMMEDIATE', priority: 0, executionTimeMs: 1000,
  simulateFailure: false, delayMs: 3000, cronExpression: '*/5 * * * *', runAt: '', payload: '{}',
  dependsOnJobId: '',
};

const editInitial = {
  name: '', description: '', priority: 0, concurrencyLimit: 5, shardKey: 'default',
  retryStrategy: 'FIXED', maxAttempts: 3, baseDelayMs: 5000,
};

export default function QueueDetails() {
  const { queueId } = useParams();
  const navigate = useNavigate();
  const [queue, setQueue] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(jobInitial);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(editInitial);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [qRes, jRes, mRes] = await Promise.all([
        api.get(`/queues/${queueId}`),
        api.get(`/queues/${queueId}/jobs`, { params: { search, status: statusFilter, limit: 50 } }),
        api.get(`/queues/${queueId}/metrics`),
      ]);
      setQueue(qRes.data.data);
      setJobs(jRes.data.data);
      setMetrics(mRes.data.data);
    } catch (err) {
      console.error('Failed to load queue details:', err);
      setError(err.response?.data?.message || 'Failed to load this queue. It may not exist, or you may not have access to it.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [queueId, search, statusFilter]);

  useEffect(() => {
    const socket = getSocket();
    const refresh = () => load();
    socket.on('job:created', refresh);
    socket.on('job:updated', refresh);
    socket.on('job:batch-created', refresh);
    const poll = setInterval(load, 10000);
    return () => {
      socket.off('job:created', refresh);
      socket.off('job:updated', refresh);
      socket.off('job:batch-created', refresh);
      clearInterval(poll);
    };
    // eslint-disable-next-line
  }, [queueId]);

  const createJob = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      let payload = {};
      try { payload = JSON.parse(form.payload || '{}'); } catch { /* keep {} */ }

      const body = {
        name: form.name,
        type: form.type,
        priority: Number(form.priority),
        executionTimeMs: Number(form.executionTimeMs),
        simulateFailure: form.simulateFailure,
        payload,
      };
      if (form.type === 'DELAYED') body.delayMs = Number(form.delayMs);
      if (form.type === 'SCHEDULED') body.runAt = form.runAt;
      if (form.type === 'RECURRING') body.cronExpression = form.cronExpression;
      if (form.dependsOnJobId.trim()) body.dependsOnJobId = form.dependsOnJobId.trim();

      await api.post(`/queues/${queueId}/jobs`, body);
      toast.success('Job created');
      setOpen(false);
      setForm(jobInitial);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create job');
    } finally {
      setCreating(false);
    }
  };

  const createBatch = async () => {
    try {
      await api.post(`/queues/${queueId}/jobs/batch`, {
        name: 'batch-job', count: 5, executionTimeMs: 800, payload: {},
      });
      toast.success('Batch of 5 jobs created');
      load();
    } catch (err) {
      toast.error('Failed to create batch');
    }
  };

  const openEdit = () => {
    setEditForm({
      name: queue.name,
      description: queue.description || '',
      priority: queue.priority,
      concurrencyLimit: queue.concurrencyLimit,
      shardKey: queue.shardKey || 'default',
      retryStrategy: queue.retryPolicy?.strategy || 'FIXED',
      maxAttempts: queue.retryPolicy?.maxAttempts || 3,
      baseDelayMs: queue.retryPolicy?.baseDelayMs || 5000,
    });
    setEditOpen(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/queues/${queueId}`, {
        name: editForm.name,
        description: editForm.description,
        priority: Number(editForm.priority),
        concurrencyLimit: Number(editForm.concurrencyLimit),
        shardKey: editForm.shardKey,
        retryPolicy: {
          strategy: editForm.retryStrategy,
          maxAttempts: Number(editForm.maxAttempts),
          baseDelayMs: Number(editForm.baseDelayMs),
        },
      });
      toast.success('Queue settings updated');
      setEditOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update queue');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader label="Loading queue" />;

  if (error || !queue) {
    return (
      <div className="space-y-4">
        <button className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink" onClick={() => navigate('/queues')}>
          <ArrowLeft size={13} /> Back to queues
        </button>
        <div className="panel p-6">
          <EmptyState
            title="Couldn't load this queue"
            description={error || 'Something went wrong loading this queue.'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink" onClick={() => navigate('/queues')}>
        <ArrowLeft size={13} /> Back to queues
      </button>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-ink">{queue.name}</h1>
            <StatusBadge status={queue.status} />
          </div>
          <p className="text-sm text-ink-muted mt-0.5">{queue.description || 'No description'}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={openEdit}>
            <Settings2 size={15} /> Edit Settings
          </button>
          <button className="btn-secondary" onClick={createBatch}>
            <Layers size={15} /> Batch (5)
          </button>
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus size={15} /> New Job
          </button>
        </div>
      </div>

      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Success Rate" value={`${metrics.successRate}%`} accent="success" />
          <StatCard label="Failure Rate" value={`${metrics.failureRate}%`} accent="danger" />
          <StatCard label="Avg Exec Time" value={`${Math.round(metrics.averageExecutionTimeMs)}ms`} />
          <StatCard label="Total Jobs" value={Object.values(metrics.statusCounts).reduce((a, b) => a + b, 0)} />
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input className="input !pl-9" placeholder="Search jobs..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {['QUEUED', 'SCHEDULED', 'CLAIMED', 'RUNNING', 'COMPLETED', 'FAILED', 'RETRY', 'DEAD_LETTER', 'CANCELLED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {jobs.length === 0 ? (
        <div className="panel"><EmptyState title="No jobs found" description="Create a job or adjust your filters." /></div>
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-canvas-border text-left text-xs text-ink-faint">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Attempts</th>
                <th className="px-5 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-canvas-soft/50 cursor-pointer" onClick={() => navigate(`/jobs/${job.id}`)}>
                  <td className="px-5 py-3 font-medium text-ink">{job.name}</td>
                  <td className="px-5 py-3 text-ink-muted">{job.type}</td>
                  <td className="px-5 py-3"><StatusBadge status={job.status} /></td>
                  <td className="px-5 py-3 text-ink-muted">{job.priority}</td>
                  <td className="px-5 py-3 text-ink-muted">{job.attempt}/{job.maxAttempts}</td>
                  <td className="px-5 py-3 text-ink-faint">{new Date(job.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create job"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={createJob} disabled={creating || !form.name.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </>
        }
      >
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="label">Job name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          </div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="IMMEDIATE">Immediate</option>
              <option value="DELAYED">Delayed</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="RECURRING">Recurring</option>
            </select>
          </div>
          {form.type === 'DELAYED' && (
            <div>
              <label className="label">Delay (ms)</label>
              <input className="input" type="number" value={form.delayMs} onChange={(e) => setForm({ ...form, delayMs: e.target.value })} />
            </div>
          )}
          {form.type === 'SCHEDULED' && (
            <div>
              <label className="label">Run at</label>
              <input className="input" type="datetime-local" value={form.runAt} onChange={(e) => setForm({ ...form, runAt: e.target.value })} />
            </div>
          )}
          {form.type === 'RECURRING' && (
            <div>
              <label className="label">Cron expression</label>
              <input className="input font-mono" value={form.cronExpression} onChange={(e) => setForm({ ...form, cronExpression: e.target.value })} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Priority</label>
              <input className="input" type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
            <div>
              <label className="label">Execution time (ms)</label>
              <input className="input" type="number" value={form.executionTimeMs} onChange={(e) => setForm({ ...form, executionTimeMs: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Payload (JSON)</label>
            <textarea className="input font-mono !h-20" value={form.payload} onChange={(e) => setForm({ ...form, payload: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <input type="checkbox" checked={form.simulateFailure} onChange={(e) => setForm({ ...form, simulateFailure: e.target.checked })} />
            Simulate failure (for testing retry logic)
          </label>
          <div className="border-t border-canvas-border pt-4">
            <label className="label">Depends on job ID (optional)</label>
            <input
              className="input font-mono"
              placeholder="Leave empty for no dependency"
              value={form.dependsOnJobId}
              onChange={(e) => setForm({ ...form, dependsOnJobId: e.target.value })}
            />
            <p className="text-[11px] text-ink-faint mt-1">
              Workflow dependency: this job won't be claimed until the referenced job COMPLETES.
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit queue settings"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={saveEdit} disabled={saving || !editForm.name.trim()}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </>
        }
      >
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="label">Queue name</label>
            <input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Priority</label>
              <input className="input" type="number" min="0" value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })} />
            </div>
            <div>
              <label className="label">Concurrency limit</label>
              <input className="input" type="number" min="1" value={editForm.concurrencyLimit} onChange={(e) => setEditForm({ ...editForm, concurrencyLimit: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Shard key</label>
            <input
              className="input font-mono"
              value={editForm.shardKey}
              onChange={(e) => setEditForm({ ...editForm, shardKey: e.target.value })}
              placeholder="default"
            />
            <p className="text-[11px] text-ink-faint mt-1">
              Only workers assigned to this shard (or the "default" shard) will claim jobs from this queue.
            </p>
          </div>
          <div className="border-t border-canvas-border pt-4">
            <p className="text-xs font-medium text-ink-muted mb-3">Retry policy</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">Strategy</label>
                <select className="input" value={editForm.retryStrategy} onChange={(e) => setEditForm({ ...editForm, retryStrategy: e.target.value })}>
                  <option value="FIXED">Fixed</option>
                  <option value="LINEAR">Linear</option>
                  <option value="EXPONENTIAL">Exponential</option>
                </select>
              </div>
              <div>
                <label className="label">Max attempts</label>
                <input className="input" type="number" min="1" value={editForm.maxAttempts} onChange={(e) => setEditForm({ ...editForm, maxAttempts: e.target.value })} />
              </div>
              <div>
                <label className="label">Base delay (ms)</label>
                <input className="input" type="number" min="0" value={editForm.baseDelayMs} onChange={(e) => setEditForm({ ...editForm, baseDelayMs: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}