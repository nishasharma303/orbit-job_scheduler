import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Orbit } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      await login(data.email, data.password);
      toast.success('Welcome back');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <Orbit size={22} className="text-accent" />
          <span className="font-semibold text-lg tracking-tight">Orbit</span>
        </div>
        <div className="panel p-7">
          <h1 className="text-base font-semibold text-ink mb-1">Sign in</h1>
          <p className="text-xs text-ink-muted mb-6">Access your job scheduling dashboard</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                placeholder="you@company.com"
                {...register('email', { required: true })}
              />
              {errors.email && <p className="text-xs text-danger mt-1">Email is required</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                {...register('password', { required: true })}
              />
              {errors.password && <p className="text-xs text-danger mt-1">Password is required</p>}
            </div>
            <button className="btn-primary w-full mt-2" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
        <p className="text-center text-xs text-ink-muted mt-5">
          Don't have an account? <Link to="/register" className="text-accent hover:underline">Create one</Link>
        </p>
      </div>
    </div>
  );
}
