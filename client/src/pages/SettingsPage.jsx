import { useState } from 'react';
import { CheckCircle2, Loader2, LogOut, Shield, User } from 'lucide-react';
import { authApi } from '../api/client';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setSaving(true);
    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      await authApi.updateProfile(payload);
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setStatus({ type: 'success', message: 'Account settings updated.' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to update settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-lg font-medium tracking-tight text-white">Settings</h1>

        <section className="rounded-xl border border-white/[0.1] bg-gradient-to-b from-[#16161b]/90 to-[#0e0e12]/95 p-6 space-y-4 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-gradient-to-b from-zinc-800 to-zinc-950 text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-medium text-white">{user?.name}</div>
              <div className="text-xs text-zinc-400 font-mono">{user?.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-white/[0.08] bg-[#0b0b0f] p-3">
              <div className="text-zinc-400">Account ID</div>
              <div className="mt-1 font-mono text-zinc-200 truncate">{user?.id}</div>
            </div>
            <div className="rounded-lg border border-white/[0.08] bg-[#0b0b0f] p-3">
              <div className="text-zinc-400">Member Since</div>
              <div className="mt-1 font-mono text-zinc-200 tabular-nums">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-white/[0.1] bg-gradient-to-b from-[#16161b]/90 to-[#0e0e12]/95 p-6 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-medium text-white">Profile &amp; Password</h2>
          </div>

          {status.message && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                status.type === 'success'
                  ? 'border-white/[0.18] bg-white/[0.06] text-white'
                  : 'border-red-500/20 bg-red-950/30 text-red-300'
              }`}
            >
              {status.type === 'success' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Display Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] px-3 py-2 text-sm text-zinc-100 focus:border-white/35 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.08]">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] px-3 py-2 text-xs font-medium text-zinc-400 hover:border-red-500/30 hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-md bg-gradient-to-b from-white to-zinc-200 px-4 py-2 text-sm font-medium text-zinc-950 hover:from-white hover:to-white disabled:opacity-50 transition-all cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save changes'}</span>
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
