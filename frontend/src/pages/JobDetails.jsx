import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Ban, Trash2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';

export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await api.get(`/jobs/${jobId}`);
    setJob(res.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [jobId]);

  const retry = async () => {
    await api.post(`/jobs/${jobId}/retry`);
    toast.success('Job re-queued');
    load();
  };
  const cancel = async () => {
    await api.post(`/jobs/${jobId}/cancel`);
    toast.success('Job cancelled');
    load();
  };
  const remove = async () => {
    await api.delete(`/jobs/${jobId}`);
    toast.success('Job deleted');
    navigate(-1);
  };

  const generateSummary = async () => {
    setSummarizing(true);
    try {
      const res = await api.post(`/jobs/${jobId}/ai-summary`);
      setSummary(res.data.data);
    } catch (err) {
      toast.error('Failed to generate summary');
    } finally {
      setSummarizing(false);
    }
  };

  if (loading || !job) return <Loader label="Loading job" />;

  return (
    <div className="space-y-6">
      <button className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink" onClick={() => navigate(-1)}>
        <ArrowLeft size={13} /> Back
      </button>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-ink">{job.name}</h1>
            <StatusBadge status={job.status} />
          </div>
          <p className="text-xs text-ink-faint mt-1 font-mono">{job.id}</p>
        </div>
        <div className="flex gap-2">
          {(job.status === 'FAILED' || job.status === 'DEAD_LETTER' || job.status === 'RETRY') && (
            <button className="btn-secondary" onClick={generateSummary} disabled={summarizing}>
              <Sparkles size={14} /> {summarizing ? 'Analyzing...' : 'AI Failure Summary'}
            </button>
          )}
          <button className="btn-secondary" onClick={retry}><RotateCcw size={14} /> Retry</button>
          <button className="btn-secondary" onClick={cancel}><Ban size={14} /> Cancel</button>
          <button className="btn-danger" onClick={remove}><Trash2 size={14} /> Delete</button>
        </div>
      </div>

      {summary && (
        <div className="panel p-5 border-accent/30">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-accent" />
            <h3 className="text-sm font-semibold text-ink">AI Failure Summary</h3>
            <span className="badge bg-accent/10 text-accent">placeholder heuristic</span>
          </div>
          <p className="text-sm text-ink-muted">{summary.summary}</p>
          {summary.signals?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {summary.signals.map((s, i) => (
                <span key={i} className="text-xs bg-canvas-soft border border-canvas-border rounded-md px-2 py-1 text-ink-muted font-mono">{s}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="panel p-5 lg:col-span-1 space-y-3">
          <h3 className="text-sm font-semibold text-ink mb-2">Details</h3>
          <Row label="Type" value={job.type} />
          <Row label="Priority" value={job.priority} />
          <Row label="Attempts" value={`${job.attempt} / ${job.maxAttempts}`} />
          <Row label="Execution time" value={`${job.executionTimeMs}ms`} />
          <Row label="Simulate failure" value={job.simulateFailure ? 'Yes' : 'No'} />
          {job.cronExpression && <Row label="Cron" value={job.cronExpression} mono />}
          {job.runAt && <Row label="Run at" value={new Date(job.runAt).toLocaleString()} />}
          {job.dependsOn && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted">Depends on</span>
              <button className="text-accent hover:underline" onClick={() => navigate(`/jobs/${job.dependsOn.id}`)}>
                {job.dependsOn.name} ({job.dependsOn.status})
              </button>
            </div>
          )}
          <Row label="Created" value={new Date(job.createdAt).toLocaleString()} />
          <div className="pt-2 border-t border-canvas-border">
            <p className="label mb-1">Payload</p>
            <pre className="text-xs bg-canvas-soft rounded-lg p-3 overflow-x-auto text-ink-muted font-mono">
              {JSON.stringify(job.payload, null, 2)}
            </pre>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-ink mb-4">Execution history</h3>
          {job.executions.length === 0 ? (
            <p className="text-sm text-ink-muted">No executions yet.</p>
          ) : (
            <div className="space-y-3">
              {job.executions.map((ex) => (
                <div key={ex.id} className="flex items-start gap-3 border-b border-canvas-border last:border-0 pb-3 last:pb-0">
                  <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${ex.result === 'SUCCESS' ? 'bg-success' : ex.result === 'FAILURE' ? 'bg-danger' : 'bg-warning'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-ink">Attempt #{ex.attemptNo} · {ex.worker?.hostname || 'unknown worker'}</p>
                      <p className="text-xs text-ink-faint">{ex.durationMs ? `${ex.durationMs}ms` : '—'}</p>
                    </div>
                    <p className="text-xs text-ink-faint mt-0.5">{new Date(ex.startedAt).toLocaleString()}</p>
                    {ex.errorMessage && <p className="text-xs text-danger mt-1">{ex.errorMessage}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-sm font-semibold text-ink mt-6 mb-4">Logs</h3>
          <div className="bg-canvas-soft rounded-lg p-3 max-h-64 overflow-y-auto space-y-1.5">
            {job.logs.length === 0 && <p className="text-xs text-ink-faint">No logs yet.</p>}
            {job.logs.map((log) => (
              <div key={log.id} className="text-xs font-mono flex gap-2">
                <span className="text-ink-faint shrink-0">{new Date(log.createdAt).toLocaleTimeString()}</span>
                <span className={log.level === 'error' ? 'text-danger' : 'text-ink-muted'}>{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-ink-muted">{label}</span>
      <span className={`text-ink ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
