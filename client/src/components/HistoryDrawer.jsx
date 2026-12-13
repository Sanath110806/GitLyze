import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Loader2, LogOut, Search, Trash2, X } from 'lucide-react';
import { analysisApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function HistoryDrawer({ open, onClose, activeId }) {
  const { logout } = useAuth();
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const searchRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    const focusTimer = setTimeout(() => {
      searchRef.current?.focus();
    }, 20);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let active = true;
    setLoading(true);
    setError('');
    analysisApi
      .list()
      .then((res) => {
        if (active) setAnalyses(res.analyses || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load analysis history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const filtered = analyses.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${item.owner}/${item.repositoryName}`.toLowerCase().includes(q);
  });

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (deletingId) return;
    setDeletingId(id);
    setError('');
    try {
      await analysisApi.remove(id);
      setAnalyses((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete analysis.');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-drawer-title"
        className="liquid-glass-island animate-drawer-slide h-full w-full max-w-md flex flex-col border-l border-white/[0.15] rounded-none sm:rounded-l-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.1] px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 id="history-drawer-title" className="text-sm font-medium text-white">Analysis History</h2>
            <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-mono text-zinc-300 tabular-nums">
              {analyses.length}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close history drawer"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-white/[0.08]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              ref={searchRef}
              type="text"
              aria-label="Filter saved repositories"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter repositories..."
              className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-white/30 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="mx-4 mt-3 rounded-xl border border-red-500/25 bg-red-950/35 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs font-mono text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading history...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              {analyses.length === 0 ? 'No saved analyses yet.' : 'No matching repositories.'}
            </div>
          ) : (
            filtered.map((item) => {
              const isCurrent = item._id === activeId;
              return (
                <Link
                  key={item._id}
                  to={`/analysis/${item._id}`}
                  onClick={onClose}
                  className={`group block rounded-xl border p-3.5 transition-all duration-150 ${
                    isCurrent
                      ? 'border-white/30 bg-white/[0.1]'
                      : 'border-white/[0.1] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-xs font-medium font-mono text-white truncate">
                        <span className="text-zinc-400">{item.owner}/</span>
                        <span className="truncate">{item.repositoryName}</span>
                        <ArrowUpRight className="h-3 w-3 text-zinc-500 group-hover:text-white shrink-0" />
                      </div>
                      <div className="mt-2 flex items-center gap-2.5 text-[11px] font-mono text-zinc-400 tabular-nums">
                        <span>{item.primaryLanguage || 'Unknown'}</span>
                        <span>·</span>
                        <span>{item.codeHealth?.score ?? 0}/100</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(item.updatedAt || item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Delete analysis"
                      aria-label={`Delete analysis for ${item.owner}/${item.repositoryName}`}
                      onClick={(e) => handleDelete(item._id, e)}
                      disabled={deletingId === item._id}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.08] hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      {deletingId === item._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </Link>
              );
            })
          )}
        </div>

        <div className="border-t border-white/[0.08] px-5 py-3 flex items-center justify-end">
          <button
            type="button"
            onClick={() => {
              logout();
              onClose();
            }}
            className="liquid-glass-btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
