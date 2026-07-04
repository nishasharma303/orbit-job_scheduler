import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, ListTree } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/appStore';

export default function Projects() {
  const { currentOrgId, setCurrentProject } = useAppStore();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    if (!currentOrgId) { setLoading(false); return; }
    setLoading(true);
    const res = await api.get(`/organizations/${currentOrgId}/projects`);
    setProjects(res.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [currentOrgId]);

  const createProject = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(`/organizations/${currentOrgId}/projects`, form);
      toast.success('Project created');
      setOpen(false);
      setForm({ name: '', description: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  const enter = (project) => {
    setCurrentProject(project.id);
    navigate('/queues');
  };

  if (!currentOrgId) {
    return (
      <div className="panel">
        <EmptyState
          icon={FolderKanban}
          title="Select an organization first"
          description="Choose an organization to view and manage its projects."
          action={<button className="btn-primary mt-2" onClick={() => navigate('/organizations')}>Go to organizations</button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Projects</h1>
          <p className="text-sm text-ink-muted mt-0.5">Projects within your organization</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={15} /> New Project
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : projects.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create a project to start defining queues and jobs."
            action={<button className="btn-primary mt-2" onClick={() => setOpen(true)}>Create project</button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <button key={p.id} onClick={() => enter(p)} className="panel p-5 text-left hover:border-accent/40 transition-colors">
              <div className="h-9 w-9 rounded-lg bg-accent-soft flex items-center justify-center mb-4">
                <FolderKanban size={16} className="text-accent" />
              </div>
              <h3 className="text-sm font-semibold text-ink">{p.name}</h3>
              <p className="text-xs text-ink-faint mt-0.5 line-clamp-2">{p.description || 'No description'}</p>
              <div className="flex items-center gap-1 mt-4 text-xs text-ink-muted">
                <ListTree size={13} /> {p._count?.queues || 0} queues
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create project"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={createProject} disabled={creating || !form.name.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Project name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Core Platform" autoFocus />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
