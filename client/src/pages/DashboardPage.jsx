import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Clock,
  FolderGit2,
  GitFork,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-10">
        {/* Repository Analyzer Input */}
        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h1 className="text-lg font-semibold text-zinc-100">Analyze a Public GitHub Repository</h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Paste a GitHub repository URL to inspect its structure, dependencies, architecture graph, and code health.
              </p>
            </div>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <FolderGit2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repository"
                  disabled={analyzing}
                  className="w-full rounded-md border border-zinc-800 bg-[#09090b] pl-9 pr-3 py-2.5 text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={analyzing || !repoUrl.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-500 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing repo...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Analyze Repository</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-500">Try:</span>
                {EXAMPLE_REPOS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    disabled={analyzing}
                    onClick={() => setRepoUrl(url)}
                    className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 transition-colors cursor-pointer"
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
                  className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-0"
                />
                <RefreshCw className="h-3 w-3 text-zinc-500" />
                <span>Bypass cache &amp; re-analyze</span>
              </label>
            </div>
          </form>

          {analyzing && (
            <div className="mt-4 rounded-md border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-2.5 text-xs text-emerald-300 font-mono flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              Fetching repository tree, manifests, key source files, and generating architecture insights...
            </div>
          )}

          {analyzeError && (
            <div className="mt-4 rounded-md border border-red-900/60 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-300">
              {analyzeError}
            </div>
          )}
        </section>

        {/* Recent Analyses */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">Analysis History</h2>
              <p className="text-xs text-zinc-500">
                {analyses.length} saved {analyses.length === 1 ? 'repository' : 'repositories'}
              </p>
            </div>

            {analyses.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search history..."
                  className="w-full rounded-md border border-zinc-800 bg-[#111114] pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            )}
          </div>

          {listError && (
            <div className="rounded-md border border-red-900/60 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-300">
              {listError}
            </div>
          )}

          {loadingList ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((idx) => (
                <div key={idx} className="h-32 rounded-lg border border-zinc-800 bg-[#111114] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111114]/50 p-10 text-center">
              <p className="text-sm text-zinc-400">
                {analyses.length === 0
                  ? 'No repositories analyzed yet. Paste a public GitHub URL above to begin.'
                  : 'No saved analyses match your search.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => (
                <Link
                  key={item._id}
                  to={`/analysis/${item._id}`}
                  className="group rounded-lg border border-zinc-800 bg-[#111114] p-4 hover:border-zinc-700 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100 font-mono truncate">
                          <span className="text-zinc-400">{item.owner}/</span>
                          <span className="text-emerald-400 truncate">{item.repositoryName}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-emerald-400 transition-colors shrink-0" />
                        </div>
                        <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                          {item.description || 'No description provided.'}
                        </p>
                      </div>

                      <button
                        type="button"
                        title="Delete analysis"
                        onClick={(e) => handleDelete(item._id, e)}
                        disabled={deletingId === item._id}
                        className="rounded p-1.5 text-zinc-500 hover:bg-zinc-900 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                      >
                        {deletingId === item._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3 text-[11px] font-mono text-zinc-400">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-300">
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
                      <span className="text-emerald-400">Health {item.codeHealth?.score ?? 0}/100</span>
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          navigate(`/analysis/${item._id}/chat`);
                        }}
                        className="inline-flex items-center gap-1 text-blue-400 hover:underline cursor-pointer"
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
