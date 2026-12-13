import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { analysisApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GitLyzeLogo } from './GitLyzeLogo';

export function AuthModal({ open, onClose, analysisId, initialMode = 'register', onAuthenticated }) {
  const { register, login } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      if (analysisId) {
        await analysisApi.claim(analysisId).catch(() => {});
      }
      onAuthenticated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-island animate-modal-enter w-full max-w-sm rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <GitLyzeLogo className="h-6 w-6" />
            <h2 className="text-base font-medium text-white">
              {mode === 'register' ? 'Sign up to save history' : 'Sign in'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/25 bg-red-950/35 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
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
              className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="liquid-glass-btn w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 cursor-pointer mt-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {submitting
                ? mode === 'register'
                  ? 'Saving...'
                  : 'Signing in...'
                : mode === 'register'
                  ? 'Create account & save'
                  : 'Sign in'}
            </span>
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-zinc-400">
          {mode === 'register' ? 'Already have an account?' : 'Need an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode((prev) => (prev === 'register' ? 'login' : 'register'));
            }}
            className="text-white hover:underline cursor-pointer"
          >
            {mode === 'register' ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}
