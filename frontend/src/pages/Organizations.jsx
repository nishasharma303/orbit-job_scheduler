import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2, Users, FolderKanban, Shield, Trash2, X, ChevronRight, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function OrgCardSkeleton() {
  return (
    <div className="panel p-5 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-9 w-9 rounded-lg bg-canvas-soft" />
        <div className="h-6 w-20 rounded-md bg-canvas-soft" />
      </div>
      <div className="h-4 w-2/3 rounded bg-canvas-soft" />
      <div className="h-3 w-1/3 rounded bg-canvas-soft mt-2" />
      <div className="flex gap-4 mt-4">
        <div className="h-3 w-16 rounded bg-canvas-soft" />
        <div className="h-3 w-16 rounded bg-canvas-soft" />
      </div>
    </div>
  );
}

export default function Organizations() {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const setCurrentOrg = useAppStore((s) => s.setCurrentOrg);
  const navigate = useNavigate();

  const [membersOpen, setMembersOpen] = useState(false);
  const [activeOrg, setActiveOrg] = useState(null);

  const load = async () => {
    setLoading(true);
    const res = await api.get('/organizations');
    setOrgs(res.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const createOrg = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/organizations', { name });
      toast.success('Organization created');
      setOpen(false);
      setName('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create organization');
    } finally {
      setCreating(false);
    }
  };

  const enter = (org) => {
    setCurrentOrg(org.id);
    navigate('/projects');
  };

  const openMembers = async (e, org) => {
    e.stopPropagation();
    const res = await api.get(`/organizations/${org.id}`);
    setActiveOrg(res.data.data);
    setMembersOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Organizations</h1>
          <p className="text-sm text-ink-muted mt-0.5">Manage the organizations you belong to</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={15} /> New Organization
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <OrgCardSkeleton key={i} />)}
        </div>
      ) : orgs.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={Building2}
            title="No organizations yet"
            description="Create an organization to start grouping projects, queues, and jobs."
            action={<button className="btn-primary mt-2" onClick={() => setOpen(true)}>Create organization</button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org) => (
            <div
              key={org.id}
              className="group panel p-5 text-left hover:border-accent/40 hover:shadow-lg hover:shadow-black/20 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
              onClick={() => enter(org)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl bg-accent-soft flex items-center justify-center text-accent text-sm font-semibold">
                  {initials(org.name) || <Building2 size={16} />}
                </div>
                <button
                  className="btn-ghost !px-2 !py-1.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => openMembers(e, org)}
                  title="Manage members"
                >
                  <Users size={13} /> Members
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-semibold text-ink truncate">{org.name}</h3>
                <ChevronRight size={14} className="text-ink-faint shrink-0 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-xs text-ink-faint mt-0.5 font-mono">{org.slug}</p>

              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-canvas-border text-xs text-ink-muted">
                <span className="flex items-center gap-1.5">
                  <FolderKanban size={13} className="text-ink-faint" />
                  {org._count?.projects || 0} projects
                </span>
                <span className="flex items-center gap-1.5">
                  <Users size={13} className="text-ink-faint" />
                  {org._count?.members || 0} members
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create organization"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={createOrg} disabled={creating || !name.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </>
        }
      >
        <label className="label">Organization name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Inc" autoFocus />
      </Modal>

      <MembersModal
        open={membersOpen}
        org={activeOrg}
        onClose={() => setMembersOpen(false)}
        onChanged={async () => {
          if (!activeOrg) return;
          const res = await api.get(`/organizations/${activeOrg.id}`);
          setActiveOrg(res.data.data);
          load();
        }}
      />
    </div>
  );
}

function MembersModal({ open, org, onClose, onChanged }) {
  const { user } = useAuthStore();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [inviting, setInviting] = useState(false);

  if (!open || !org) return null;

  const myMembership = org.members?.find((m) => m.user.id === user?.id);
  const isAdmin = myMembership?.role === 'ADMIN';

  const invite = async (e) => {
    e.preventDefault();
    setInviting(true);
    try {
      await api.post(`/organizations/${org.id}/members`, { email, role });
      toast.success('Member added');
      setEmail('');
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (memberId, newRole) => {
    try {
      await api.put(`/organizations/${org.id}/members/${memberId}`, { role: newRole });
      toast.success('Role updated');
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const removeMember = async (memberId) => {
    try {
      await api.delete(`/organizations/${org.id}/members/${memberId}`);
      toast.success('Member removed');
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative panel w-full max-w-lg p-6 shadow-2xl shadow-black/40">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-accent-soft flex items-center justify-center text-accent text-xs font-semibold shrink-0">
              {initials(org.name)}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">{org.name}</h3>
              <p className="text-xs text-ink-faint mt-0.5 flex items-center gap-1">
                {isAdmin && <Crown size={11} className="text-accent" />}
                {isAdmin ? 'You are an admin of this organization' : 'You are a member of this organization'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-ink-faint hover:text-ink transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto mb-5 -mx-1 px-1">
          {org.members?.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-canvas-soft border border-canvas-border hover:border-accent/30 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-7 w-7 rounded-full bg-canvas-border flex items-center justify-center text-[10px] font-semibold text-ink-muted shrink-0">
                  {initials(m.user.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-ink truncate">{m.user.name}</p>
                  <p className="text-xs text-ink-faint truncate">{m.user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin ? (
                  <select
                    className="input !w-auto !py-1 !text-xs"
                    value={m.role}
                    onChange={(e) => changeRole(m.id, e.target.value)}
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="MEMBER">MEMBER</option>
                  </select>
                ) : (
                  <span className="badge bg-accent/10 text-accent">
                    <Shield size={11} /> {m.role}
                  </span>
                )}
                {isAdmin && (
                  <button
                    className="btn-ghost !px-2 !py-1.5 text-danger hover:bg-danger/10 transition-colors"
                    onClick={() => removeMember(m.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {isAdmin ? (
          <form onSubmit={invite} className="border-t border-canvas-border pt-4 flex gap-2">
            <input
              className="input flex-1"
              type="email"
              placeholder="colleague@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <select className="input !w-28" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button className="btn-primary shrink-0" disabled={inviting}>
              {inviting ? 'Adding...' : 'Add'}
            </button>
          </form>
        ) : (
          <p className="text-xs text-ink-faint border-t border-canvas-border pt-4">
            Only organization admins can invite or remove members.
          </p>
        )}
        <p className="text-[11px] text-ink-faint mt-3">
          Note: the person you invite must already have an Orbit account with that email.
        </p>
      </div>
    </div>
  );
}