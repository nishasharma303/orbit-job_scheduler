import { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import api from '../api/axios';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/appStore';

export default function Logs() {
  const { currentProjectId } = useAppStore();
  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState('');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      if (!currentProjectId) { setLoading(false); return; }
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/projects/${currentProjectId}/queues`);
        setQueues(res.data.data);
        if (res.data.data.length) {
          setSelectedQueue(res.data.data[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load queues for Logs page:', err);
        setError(err.response?.data?.message || 'Failed to load queues');
        setLoading(false);
      }
    })();
  }, [currentProjectId]);

  useEffect(() => {
    (async () => {
      if (!selectedQueue) return;
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/queues/${selectedQueue}/jobs`, { params: { limit: 20, sortBy: 'updatedAt' } });
        setJobs(res.data.data);
      } catch (err) {
        console.error('Failed to load jobs for Logs page:', err);
        setError(err.response?.data?.message || 'Failed to load jobs');
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedQueue]);

  if (!currentProjectId) return <div className="panel"><EmptyState icon={ScrollText} title="Select a project first" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-ink">Logs</h1>
        <p className="text-sm text-ink-muted mt-0.5">Recently updated jobs. Open a job to see its full execution log.</p>
      </div>

      {queues.length > 0 && (
        <select className="input !w-auto" value={selectedQueue} onChange={(e) => setSelectedQueue(e.target.value)}>
          {queues.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
        </select>
      )}

      {error && (
        <div className="panel p-4 border-danger/30">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {loading ? (
        <Loader />
      ) : queues.length === 0 ? (
        <div className="panel"><EmptyState icon={ScrollText} title="No queues in this project" description="Create a queue first, then jobs will show up here." /></div>
      ) : jobs.length === 0 ? (
        <div className="panel"><EmptyState icon={ScrollText} title="No jobs yet" description="Create a job in this queue to see it here." /></div>
      ) : (
        <div className="panel divide-y divide-canvas-border">
          {jobs.map((j) => (
            <a key={j.id} href={`/jobs/${j.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-canvas-soft/50">
              <span className="text-sm text-ink">{j.name}</span>
              <span className="text-xs text-ink-faint">{new Date(j.updatedAt).toLocaleString()}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}