import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  FolderGit2,
  GitFork,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { analysisApi } from '../api/client';
import { Navbar } from '../components/Navbar';

const EXAMPLE_REPOS = [
  'https://github.com/expressjs/express',
  'https://github.com/pallets/flask',
  'https://github.com/vitejs/vite',
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState('');
  const [forceRefresh, setForceRefresh] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');

  const [analyses, setAnalyses] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const fetchAnalyses = async () => {
    setLoadingList(true);
    setListError('');
    try {
      const data = await analysisApi.list();
      setAnalyses(data.analyses || []);
    } catch (err) {
      setListError(err.message || 'Failed to load recent analyses.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchAnalyses();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!repoUrl.trim() || analyzing) return;

    setAnalyzeError('');
    setAnalyzing(true);
    try {
      const res = await analysisApi.analyze(repoUrl.trim(), forceRefresh);
      navigate(`/analysis/${res.analysis._id}`);
    } catch (err) {
      setAnalyzeError(err.message || 'Could not analyze repository.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (deletingId) return;

    setDeletingId(id);
    try {
      await analysisApi.remove(id);
      setAnalyses((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setListError(err.message || 'Failed to delete analysis.');
    } finally {
      setDeletingId('');
    }
  };

  const filtered = analyses.filter((item) => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      `${item.owner}/${item.repositoryName}`.toLowerCase().includes(q) ||
      (item.primaryLanguage || '').toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-10">
        {/* Repository Analyzer Input */}
        <section className="rounded-xl border border-white/[0.1] bg-gradient-to-b from-[#17171d]/90 to-[#0e0e12]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-sm">
          <h1 className="text-base font-medium text-white mb-4">Analyze Repository</h1>

          <form onSubmit={handleAnalyze} className="space-y-3.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <FolderGit2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repository"
                  disabled={analyzing}
                  className="w-full rounded-md border border-white/[0.12] bg-[#0a0a0d] pl-9 pr-3 py-2.5 text-sm font-mono text-zinc-100 placeholder-zinc-500 focus:border-white/35 focus:outline-none disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={analyzing || !repoUrl.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-b from-white to-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:from-white hover:to-white disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {EXAMPLE_REPOS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    disabled={analyzing}
                    onClick={() => setRepoUrl(url)}
                    className="rounded-md border border-white/[0.1] bg-[#0c0c10] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
                  >
                    {url.replace('https://github.com/', '')}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={forceRefresh}
                  onChange={(e) => setForceRefresh(e.target.checked)}
                  className="rounded border-white/25 bg-[#0a0a0d] accent-white"
                />
                <RefreshCw className="h-3 w-3 text-zinc-400" />
                <span>Bypass cache</span>
              </label>
            </div>
          </form>

          {analyzing && (
            <div className="mt-4 rounded-md border border-white/[0.12] bg-[#0b0b0f] px-3.5 py-2.5 text-xs text-zinc-200 font-mono flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-white" />
              Fetching repository tree, manifests, and architecture...
            </div>
          )}

          {analyzeError && (
            <div className="mt-4 rounded-md border border-red-500/20 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-300">
              {analyzeError}
            </div>
          )}
        </section>

        {/* Recent Analyses */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-medium text-white">History</h2>
              {analyses.length > 0 && (
                <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-mono text-zinc-300 tabular-nums">
                  {analyses.length}
                </span>
              )}
            </div>

            {analyses.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search repositories..."
                  className="w-full rounded-md border border-white/[0.1] bg-[#121216]/90 pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-white/30 focus:outline-none"
                />
              </div>
            )}
          </div>

          {listError && (
            <div className="rounded-md border border-red-500/20 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-300">
              {listError}
            </div>
          )}

          {loadingList ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((idx) => (
                <div key={idx} className="h-32 rounded-xl border border-white/[0.1] bg-[#141418]/80 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.14] bg-[#121216]/60 p-10 text-center">
              <p className="text-sm text-zinc-400">
                {analyses.length === 0
                  ? 'No repositories analyzed yet.'
                  : 'No saved analyses match your search.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => (
                <Link
                  key={item._id}
                  to={`/analysis/${item._id}`}
                  className="group rounded-xl border border-white/[0.1] bg-gradient-to-b from-[#16161b]/90 to-[#0e0e12]/95 p-4 hover:border-white/25 transition-all flex flex-col justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-white font-mono truncate">
                        <span className="text-zinc-400">{item.owner}/</span>
                        <span className="truncate">{item.repositoryName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
                      </div>
                      {item.description && (
                        <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      title="Delete analysis"
                      onClick={(e) => handleDelete(item._id, e)}
                      disabled={deletingId === item._id}
                      className="rounded p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      {deletingId === item._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-[11px] font-mono text-zinc-400 tabular-nums">
                    <div className="flex items-center gap-3">
                      <span className="rounded bg-[#0b0b0f] border border-white/[0.1] px-2 py-0.5 text-zinc-200">
                        {item.primaryLanguage || 'Unknown'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-zinc-500" />
                        {item.stars ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitFork className="h-3 w-3 text-zinc-500" />
                        {item.forks ?? 0}
                      </span>
                      <span>{item.fileCount ?? 0} files</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-zinc-200">{item.codeHealth?.score ?? 0}/100</span>
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          navigate(`/analysis/${item._id}/chat`);
                        }}
                        className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Chat
                      </span>
                      <span className="inline-flex items-center gap-1 text-zinc-500">
                        <Clock className="h-3 w-3" />
                        {new Date(item.updatedAt || item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
