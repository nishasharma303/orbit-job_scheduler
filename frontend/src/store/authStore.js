import { create } from 'zustand';
import api from '../api/axios';

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('ojs_user') || 'null'),
  token: localStorage.getItem('ojs_token') || null,
  loading: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user, token } = res.data.data;
      localStorage.setItem('ojs_token', token);
      localStorage.setItem('ojs_user', JSON.stringify(user));
      set({ user, token, loading: false });
      return user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  register: async (name, email, password) => {
    set({ loading: true });
    try {
      const res = await api.post('/auth/register', { name, email, password });
      const { user, token } = res.data.data;
      localStorage.setItem('ojs_token', token);
      localStorage.setItem('ojs_user', JSON.stringify(user));
      set({ user, token, loading: false });
      return user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem('ojs_token');
    localStorage.removeItem('ojs_user');
    set({ user: null, token: null });
  },
}));
