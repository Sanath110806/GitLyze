import { useEffect, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { History, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from './AuthModal';
import { GitLyzeLogo } from './GitLyzeLogo';
import { HistoryDrawer } from './HistoryDrawer';

function FloatingAnalysisNavbar({ user, targetWidthClass, onOpenAuth, onOpenHistory }) {
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    let frame2;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => setGrown(true));
    });
    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 z-30 h-20 bg-gradient-to-b from-[#070709] via-[#070709]/80 to-transparent"
      />
      <header
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] ${
          grown ? `${targetWidthClass} opacity-100 translate-y-0` : 'max-w-[420px] opacity-0 -translate-y-1.5'
        } transition-[max-width,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      >
      <div className="liquid-glass-island flex h-12 items-center justify-between rounded-full px-2">
        <Link to="/" className="flex items-center gap-2.5 group pr-2 shrink-0">
          <GitLyzeLogo className="h-8 w-8 transition-transform duration-200 group-hover:scale-105" />
          <span className="text-sm font-semibold tracking-[-0.01em] text-white">
            GitLyze
          </span>
        </Link>

        {user ? (
          <button
            type="button"
            onClick={onOpenHistory}
            className="liquid-glass-btn-subtle inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-white cursor-pointer shrink-0"
          >
            <History className="h-3.5 w-3.5 text-zinc-300" />
            <span className="max-w-[160px] truncate">{user.name}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="liquid-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white cursor-pointer shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Sign up</span>
          </button>
        )}
      </div>
      </header>
    </>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const analysisMatch = useMatch('/analysis/:id/*');
  const analysisId = analysisMatch?.params?.id;

  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const isLanding = location.pathname === '/';
  const isChatView = location.pathname.endsWith('/chat');
  const isAnalysisView = location.pathname.startsWith('/analysis/');

  const targetWidthClass = isChatView ? 'max-w-[976px]' : 'max-w-[1232px]';

  return (
    <>
      {isLanding ? (
        <header className="fixed top-0 inset-x-0 z-40 px-6 sm:px-8 pt-6 pointer-events-none">
          <div className="flex items-center justify-between">
            <Link to="/" className="pointer-events-auto flex items-center gap-3 group">
              <GitLyzeLogo className="h-9 w-9 sm:h-10 sm:w-10 transition-transform duration-200 group-hover:scale-105" />
              <span className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-white">
                GitLyze
              </span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="pointer-events-auto liquid-glass-btn-subtle inline-flex h-9 sm:h-10 items-center gap-2 rounded-full px-4 text-xs font-medium text-white cursor-pointer"
              >
                <History className="h-3.5 w-3.5 text-zinc-300" />
                <span className="max-w-[160px] truncate">{user.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="pointer-events-auto liquid-glass-btn inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Sign up</span>
              </button>
            )}
          </div>
        </header>
      ) : isAnalysisView ? (
        <FloatingAnalysisNavbar
          user={user}
          targetWidthClass={targetWidthClass}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
        />
      ) : null}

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
