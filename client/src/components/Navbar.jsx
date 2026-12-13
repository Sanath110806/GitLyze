import { useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { History, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from './AuthModal';
import { GitLyzeLogo } from './GitLyzeLogo';
import { HistoryDrawer } from './HistoryDrawer';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const analysisMatch = useMatch('/analysis/:id/*');
  const analysisId = analysisMatch?.params?.id;

  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const isChatView = location.pathname.endsWith('/chat');
  const isAnalysisView = location.pathname.startsWith('/analysis/');

  const widthClass = isChatView
    ? 'max-w-[976px]'
    : isAnalysisView
      ? 'max-w-[1232px]'
      : 'max-w-[740px]';

  return (
    <>
      <header
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] ${widthClass} transition-[max-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      >
        <div className="liquid-glass-island flex h-12 items-center justify-between rounded-full px-2">
          <Link to="/" className="flex items-center gap-2.5 group pr-2">
            <GitLyzeLogo className="h-8 w-8 transition-transform duration-200 group-hover:scale-105" />
            <span className="text-sm font-semibold tracking-tight text-white">
              GitLyze
            </span>
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="liquid-glass-btn-subtle inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-white cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-zinc-300" />
              <span className="max-w-[160px] truncate">{user.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="liquid-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white cursor-pointer"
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
