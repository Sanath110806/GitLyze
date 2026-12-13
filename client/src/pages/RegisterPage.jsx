import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { GitLyzeLogo } from '../components/GitLyzeLogo';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm animate-fade-up">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8 group">
          <GitLyzeLogo className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
          <span className="text-base font-semibold tracking-tight text-white">GitLyze</span>
        </Link>

        <div className="liquid-glass rounded-2xl p-6">
          <h1 className="text-base font-medium text-white">Sign up</h1>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/20 bg-red-950/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="liquid-glass-btn w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Creating account...' : 'Create account'}</span>
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="text-white hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
