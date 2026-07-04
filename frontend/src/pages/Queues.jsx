import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ListTree, Pause, Play, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useAppStore } from '../store/appStore';

const initialForm = {
  name: '', description: '', priority: 0, concurrencyLimit: 5,
  retryStrategy: 'EXPONENTIAL', maxAttempts: 3, baseDelayMs: 5000,
};

export default function Queues() {
  const { currentProjectId } = useAppStore();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    if (!currentProjectId) { setLoading(false); return; }
    setLoading(true);
    const res = await api.get(`/projects/${currentProjectId}/queues`);
    setQueues(res.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [currentProjectId]);

  const createQueue = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(`/projects/${currentProjectId}/queues`, {
        name: form.name,
        description: form.description,
        priority: Number(form.priority),
        concurrencyLimit: Number(form.concurrencyLimit),
        retryPolicy: {
          strategy: form.retryStrategy,
          maxAttempts: Number(form.maxAttempts),
          baseDelayMs: Number(form.baseDelayMs),
        },
      });
      toast.success('Queue created');
      setOpen(false);
      setForm(initialForm);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create queue');
    } finally {
      setCreating(false);
    }
  };

  const toggleQueue = async (queue) => {
    const action = queue.status === 'RUNNING' ? 'pause' : 'resume';
    try {
      await api.post(`/queues/${queue.id}/${action}`);
      toast.success(`Queue ${action}d`);
      load();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  if (!currentProjectId) {
    return (
      <div className="panel">
        <EmptyState
          icon={ListTree}
          title="Select a project first"
          description="Choose a project to view and manage its queues."
          action={<button className="btn-primary mt-2" onClick={() => navigate('/projects')}>Go to projects</button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Queues</h1>
          <p className="text-sm text-ink-muted mt-0.5">Configure priority, concurrency, and retry behavior</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={15} /> New Queue
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : queues.length === 0 ? (
        <div className="panel">
          <EmptyState icon={ListTree} title="No queues yet" description="Create a queue to start scheduling jobs." />
        </div>
      ) : (
        <div className="panel divide-y divide-canvas-border">
          {queues.map((q) => (
            <div key={q.id} className="flex items-center justify-between px-5 py-4 hover:bg-canvas-soft/50 transition-colors">
              <button className="flex items-center gap-3 text-left flex-1 min-w-0" onClick={() => navigate(`/queues/${q.id}`)}>
                <div className="h-9 w-9 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                  <ListTree size={15} className="text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink truncate">{q.name}</p>
                    <StatusBadge status={q.status} />
                  </div>
                  <p className="text-xs text-ink-faint mt-0.5">
                    priority {q.priority} · concurrency {q.concurrencyLimit} · {q._count?.jobs || 0} jobs · retry: {q.retryPolicy?.strategy || 'none'}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <button className="btn-ghost !px-2 !py-2" onClick={() => toggleQueue(q)} title={q.status === 'RUNNING' ? 'Pause' : 'Resume'}>
                  {q.status === 'RUNNING' ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button className="btn-ghost !px-2 !py-2" onClick={() => navigate(`/queues/${q.id}`)}>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create queue"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={createQueue} disabled={creating || !form.name.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </>
        }
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <div>
            <label className="label">Queue name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="email-notifications" autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Priority</label>
              <input className="input" type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
            <div>
              <label className="label">Concurrency limit</label>
              <input className="input" type="number" value={form.concurrencyLimit} onChange={(e) => setForm({ ...form, concurrencyLimit: e.target.value })} />
            </div>
          </div>
          <div className="border-t border-canvas-border pt-4">
            <p className="text-xs font-medium text-ink-muted mb-3">Retry policy</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">Strategy</label>
                <select className="input" value={form.retryStrategy} onChange={(e) => setForm({ ...form, retryStrategy: e.target.value })}>
                  <option value="FIXED">Fixed</option>
                  <option value="LINEAR">Linear</option>
                  <option value="EXPONENTIAL">Exponential</option>
                </select>
              </div>
              <div>
                <label className="label">Max attempts</label>
                <input className="input" type="number" value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })} />
              </div>
              <div>
                <label className="label">Base delay (ms)</label>
                <input className="input" type="number" value={form.baseDelayMs} onChange={(e) => setForm({ ...form, baseDelayMs: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
