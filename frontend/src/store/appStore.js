import { create } from 'zustand';

// Tracks the currently selected organization/project across the app,
// persisted to localStorage so a refresh doesn't lose context.
export const useAppStore = create((set) => ({
  currentOrgId: localStorage.getItem('ojs_org') || null,
  currentProjectId: localStorage.getItem('ojs_project') || null,

  setCurrentOrg: (id) => {
    localStorage.setItem('ojs_org', id || '');
    set({ currentOrgId: id, currentProjectId: null });
  },
  setCurrentProject: (id) => {
    localStorage.setItem('ojs_project', id || '');
    set({ currentProjectId: id });
  },
}));
