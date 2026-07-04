import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './layouts/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Organizations from './pages/Organizations';
import Projects from './pages/Projects';
import Queues from './pages/Queues';
import QueueDetails from './pages/QueueDetails';
import JobDetails from './pages/JobDetails';
import DeadLetterQueue from './pages/DeadLetterQueue';
import Workers from './pages/Workers';
import Logs from './pages/Logs';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/queues" element={<Queues />} />
        <Route path="/queues/:queueId" element={<QueueDetails />} />
        <Route path="/jobs/:jobId" element={<JobDetails />} />
        <Route path="/dead-letter" element={<DeadLetterQueue />} />
        <Route path="/workers" element={<Workers />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
