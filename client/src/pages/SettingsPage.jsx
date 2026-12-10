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
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Profile &amp; Settings</h1>
          <p className="mt-1 text-xs text-zinc-400">Manage your GitLyze account details and credentials.</p>
        </div>

        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-[#09090b] text-emerald-400">
              <User className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-zinc-100">{user?.name}</div>
              <div className="text-xs text-zinc-400 font-mono">{user?.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-md border border-zinc-800 bg-[#09090b] p-3">
              <div className="text-zinc-500">Account ID</div>
              <div className="mt-1 font-mono text-zinc-300 truncate">{user?.id}</div>
            </div>
            <div className="rounded-md border border-zinc-800 bg-[#09090b] p-3">
              <div className="text-zinc-500">Member Since</div>
              <div className="mt-1 font-mono text-zinc-300">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-medium text-zinc-100">Update Profile &amp; Password</h2>
          </div>

          {status.message && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                status.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-900/60 bg-red-950/30 text-red-300'
              }`}
            >
              {status.type === 'success' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Display Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Current Password <span className="text-zinc-500">(if changing)</span>
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  New Password <span className="text-zinc-500">(optional)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-400 hover:border-red-900/60 hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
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
