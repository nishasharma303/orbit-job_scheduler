import { useEffect, useState } from 'react';
import { Skull, RotateCcw, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/appStore';

export default function DeadLetterQueue() {
  const { currentProjectId } = useAppStore();
  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState('');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadQueues = async () => {
    if (!currentProjectId) { setLoading(false); return; }
    const res = await api.get(`/projects/${currentProjectId}/queues`);
    setQueues(res.data.data);
    if (res.data.data.length) setSelectedQueue(res.data.data[0].id);
    else setLoading(false);
  };

  const loadEntries = async () => {
    if (!selectedQueue) return;
    setLoading(true);
    const res = await api.get(`/queues/${selectedQueue}/jobs/dead-letter`);
    setEntries(res.data.data);
    setLoading(false);
  };

  useEffect(() => { loadQueues(); }, [currentProjectId]);
  useEffect(() => { loadEntries(); }, [selectedQueue]);

  const retryJob = async (jobId) => {
    await api.post(`/jobs/${jobId}/dead-letter/retry`);
    toast.success('Job requeued');
    loadEntries();
  };

  const deleteJob = async (jobId) => {
    await api.delete(`/jobs/${jobId}`);
    toast.success('Job deleted');
    loadEntries();
  };

  if (!currentProjectId) {
    return <div className="panel"><EmptyState icon={Skull} title="Select a project first" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-ink">Dead Letter Queue</h1>
        <p className="text-sm text-ink-muted mt-0.5">Jobs that exhausted all retry attempts</p>
      </div>

      {queues.length > 0 && (
        <select className="input !w-auto" value={selectedQueue} onChange={(e) => setSelectedQueue(e.target.value)}>
          {queues.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
        </select>
      )}

      {loading ? (
        <Loader />
      ) : entries.length === 0 ? (
        <div className="panel"><EmptyState icon={Skull} title="Nothing here" description="No jobs have been dead-lettered for this queue." /></div>
      ) : (
        <div className="panel divide-y divide-canvas-border">
          {entries.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between px-5 py-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{entry.job.name}</p>
                <p className="text-xs text-danger mt-0.5 truncate">{entry.reason}</p>
                <p className="text-xs text-ink-faint mt-0.5">{entry.attempts} attempts · {new Date(entry.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button className="btn-ghost !px-2 !py-2" onClick={() => navigate(`/jobs/${entry.job.id}`)}><Eye size={14} /></button>
                <button className="btn-secondary" onClick={() => retryJob(entry.job.id)}><RotateCcw size={14} /> Retry</button>
                <button className="btn-danger" onClick={() => deleteJob(entry.job.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
