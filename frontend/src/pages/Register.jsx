import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Orbit } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Register() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const doRegister = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      await doRegister(data.name, data.email, data.password);
      toast.success('Account created');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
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
          <h1 className="text-base font-semibold text-ink mb-1">Create your account</h1>
          <p className="text-xs text-ink-muted mb-6">Start scheduling and monitoring jobs</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input className="input" placeholder="Ada Lovelace" {...register('name', { required: true })} />
              {errors.name && <p className="text-xs text-danger mt-1">Name is required</p>}
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" placeholder="you@company.com" {...register('email', { required: true })} />
              {errors.email && <p className="text-xs text-danger mt-1">Email is required</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                placeholder="At least 8 characters"
                {...register('password', { required: true, minLength: 8 })}
              />
              {errors.password && <p className="text-xs text-danger mt-1">Password must be at least 8 characters</p>}
            </div>
            <button className="btn-primary w-full mt-2" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>
        <p className="text-center text-xs text-ink-muted mt-5">
          Already have an account? <Link to="/login" className="text-accent hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
