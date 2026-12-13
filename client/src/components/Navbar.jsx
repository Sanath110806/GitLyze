import { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from './AuthModal';
import { GitLyzeLogo } from './GitLyzeLogo';
import { HistoryDrawer } from './HistoryDrawer';

export function Navbar({ analysisId, onSignedUp }) {
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  return (
    <>
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[min(95vw,1120px)] animate-fade-up">
        <div className="liquid-glass-island flex h-12 items-center justify-between rounded-full px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <GitLyzeLogo className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
            <span className="text-sm font-semibold tracking-tight text-white">
              GitLyze
            </span>
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="liquid-glass-btn-subtle inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-zinc-300" />
              <span className="max-w-[160px] truncate">{user.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Sign up</span>
            </button>
          )}
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        analysisId={analysisId}
        onAuthenticated={onSignedUp}
      />

      {user && (
        <HistoryDrawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          activeId={analysisId}
        />
      )}
    </>
  );
}
