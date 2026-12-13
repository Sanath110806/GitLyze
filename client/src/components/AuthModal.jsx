import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { analysisApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GitLyzeLogo } from './GitLyzeLogo';

export function AuthModal({ open, onClose, analysisId, onAuthenticated }) {
  const { quickSignup } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Please enter at least 2 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await quickSignup(clean);
      if (analysisId) {
        await analysisApi.claim(analysisId).catch(() => {});
      }
      setName('');
      onAuthenticated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save your session.');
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
            <h2 className="text-base font-medium text-white">Sign up</h2>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Your name</label>
            <input
              type="text"
              required
              autoFocus
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-xl border border-white/[0.14] bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || name.trim().length < 2}
            className="liquid-glass-btn w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-45 cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Saving...' : 'Continue'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
