import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GitBranch, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from || '/dashboard';
  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm animate-fade-up">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8 group">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.16] bg-gradient-to-b from-zinc-800 to-zinc-950 text-white">
            <GitBranch className="h-3.5 w-3.5" />
          </div>
          <span className="text-base font-semibold tracking-tight text-white">GitLyze</span>
        </Link>

        <div className="rounded-xl border border-white/[0.12] bg-gradient-to-b from-[#17171d]/95 to-[#0e0e12]/95 p-6 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <h1 className="text-base font-medium text-white">Sign in</h1>

          {error && (
            <div className="mt-4 rounded-md border border-red-500/20 bg-red-950/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-md bg-gradient-to-b from-white to-zinc-200 px-4 py-2 text-sm font-medium text-zinc-950 hover:from-white hover:to-white disabled:opacity-50 transition-all cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-white hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
