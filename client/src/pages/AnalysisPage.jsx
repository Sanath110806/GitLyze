import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  ExternalLink,
  FileCode2,
  FolderTree as FolderTreeIcon,
  GitBranch,
  GitFork,
  History,
  Layers,
  Lightbulb,
  Loader2,
  Maximize2,
  Minus,
  Package,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analysisApi } from '../api/client';
import { ArchitectureGraph } from '../components/ArchitectureGraph';
import { AuthModal } from '../components/AuthModal';
import { ChatPanel } from '../components/ChatPanel';
import { FolderTree } from '../components/FolderTree';
import { HistoryDrawer } from '../components/HistoryDrawer';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const LANG_SHADES = ['#f4f4f5', '#d4d4d8', '#a1a1aa', '#71717a', '#52525b', '#3f3f46'];

const TABS = [
  { id: 'overview', label: 'Overview', icon: FileCode2 },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'structure', label: 'Files', icon: FolderTreeIcon },
  { id: 'quality', label: 'Quality', icon: ShieldCheck },
  { id: 'chat', label: 'Assistant', icon: Bot },
];

export function AnalysisPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [depFilter, setDepFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setJustSaved(false);

    analysisApi
      .getById(id)
      .then((res) => {
        if (active) setAnalysis(res.analysis);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load analysis.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleReanalyze = async () => {
    if (!analysis || refreshing) return;
    setRefreshing(true);
    setError('');
    try {
      const res = await analysisApi.analyze(analysis.repositoryUrl, true);
      setAnalysis(res.analysis);
    } catch (err) {
      setError(err.message || 'Re-analysis failed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    if (!analysis || deleting) return;
    setDeleting(true);
    try {
      await analysisApi.remove(analysis._id);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to delete analysis.');
      setDeleting(false);
    }
  };

  const filteredDeps = useMemo(() => {
    if (!analysis?.dependencies) return [];
    const q = depFilter.trim().toLowerCase();
    if (!q) return analysis.dependencies;
    return analysis.dependencies.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.source || '').toLowerCase().includes(q) ||
        (d.kind || '').toLowerCase().includes(q)
    );
  }, [analysis, depFilter]);

  if (loading) {
    return (
      <div className="min-h-screen text-zinc-100">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-32 pb-20 flex items-center justify-center gap-3 text-xs font-mono text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-white" />
          Loading repository analysis...
        </div>
      </div>
    );
  }

  if (error && !analysis) {
    return (
      <div className="min-h-screen text-zinc-100">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-28 pb-16 space-y-4">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <div className="liquid-glass rounded-2xl border-red-500/25 bg-red-950/30 p-6 text-sm text-red-300">{error}</div>
        </div>
      </div>
    );
  }

  const repoFullName = `${analysis.owner}/${analysis.repositoryName}`;
  const healthScore = analysis.codeHealth?.score ?? 0;
  const metrics = analysis.codeHealth?.metrics || {};
  const languages = (analysis.languages || []).slice(0, 6);
  const signalItems = [
    ['README', metrics.hasReadme],
    ['Tests', metrics.hasTests],
    ['Linter', metrics.hasLinting],
    ['CI/CD', metrics.hasCiCd],
    ['Docker', metrics.hasDocker],
    ['.env.example', metrics.hasEnvExample],
  ];

  return (
    <div className="min-h-screen text-zinc-100">
      <Navbar analysisId={analysis._id} onSignedUp={() => setJustSaved(true)} />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-24 pb-12 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 animate-fade-up">
          <div className="space-y-2 flex-1 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Analyse another repo</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight font-mono text-white truncate">
                <span className="text-zinc-400">{analysis.owner}/</span>
                {analysis.repositoryName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-mono text-zinc-300">
                <GitBranch className="h-3 w-3 text-zinc-400" />
                {analysis.defaultBranch}
              </span>
            </div>

            {analysis.description && (
              <p className="text-sm text-zinc-400 max-w-3xl leading-relaxed">{analysis.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={analysis.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              className="liquid-glass-btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <Link
              to={`/analysis/${analysis._id}/chat`}
              className="liquid-glass-btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white"
            >
              <Maximize2 className="h-3 w-3" />
              <span>Full Chat</span>
            </Link>
            <button
              type="button"
              onClick={handleReanalyze}
              disabled={refreshing}
              className="liquid-glass-btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing' : 'Re-analyse'}</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="liquid-glass-btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-red-500/35 hover:text-red-400 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Delete</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                <span>{justSaved ? 'Saved · History' : 'History'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Sign up</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/25 bg-red-950/35 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Unified Metric Strip */}
        <div
          style={{ animationDelay: '70ms' }}
          className="liquid-glass animate-fade-up grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] rounded-2xl overflow-hidden"
        >
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">Language</div>
            <div className="mt-1 text-sm font-medium text-white truncate">
              {analysis.primaryLanguage || 'Unknown'}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">Files / Dirs</div>
            <div className="mt-1 text-sm font-medium text-white font-mono tabular-nums">
              {analysis.fileCount} / {analysis.directoryCount}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">Dependencies</div>
            <div className="mt-1 text-sm font-medium text-white font-mono tabular-nums">
              {analysis.dependencies?.length ?? 0}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">Stars / Forks</div>
            <div className="mt-1 flex items-center gap-2.5 text-sm font-medium text-white font-mono tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3 w-3 text-zinc-400" />
                {analysis.stars}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3 w-3 text-zinc-400" />
                {analysis.forks}
              </span>
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">License</div>
            <div className="mt-1 text-sm font-medium text-white font-mono truncate">
              {analysis.license || 'None'}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] text-zinc-400">Health</div>
            <div className="mt-1 text-sm font-medium text-white font-mono tabular-nums">
              {healthScore} <span className="text-zinc-400 text-xs">/ 100</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.1] pb-2">
          {TABS.map(({ id: tabId, label, icon: Icon }) => {
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-white/[0.14] text-white border border-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {tabId === 'structure' && (
                  <span className="rounded-full bg-white/[0.1] px-1.5 py-0.5 text-[10px] font-mono text-zinc-300 tabular-nums">
                    {analysis.fileCount}
                  </span>
                )}
                {tabId === 'quality' && (
                  <span className="rounded-full bg-white/[0.1] px-1.5 py-0.5 text-[10px] font-mono text-zinc-300 tabular-nums">
                    {healthScore}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div key="overview" className="animate-panel-enter space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left column: Architecture & Key Modules */}
              <div className="lg:col-span-8 liquid-glass rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-medium text-white">Architecture</h2>
                  <div className="flex items-center gap-2.5">
                    {analysis.architecture?.pattern && (
                      <span className="rounded-full border border-white/[0.14] bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-mono text-zinc-200">
                        {analysis.architecture.pattern}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('architecture')}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Open map</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-zinc-300">
                  {analysis.architecture?.summary || 'No architecture summary available.'}
                </p>

                {analysis.architecture?.entryPoints?.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-zinc-400">Entry Points</div>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.architecture.entryPoints.map((ep) => (
                        <span
                          key={ep}
                          className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-xs font-mono text-zinc-200"
                        >
                          {ep}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.architecture?.keyModules?.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                    <div className="text-xs text-zinc-400">Key Modules</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {analysis.architecture.keyModules.map((mod) => (
                        <div
                          key={mod.path}
                          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 hover:border-white/[0.18] hover:bg-white/[0.05] transition-all duration-150"
                        >
                          <div className="text-xs font-mono text-zinc-100 truncate">{mod.path}</div>
                          <div className="mt-1 text-xs text-zinc-400 leading-relaxed">{mod.responsibility}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column: Languages + Health Snapshot */}
              <div className="lg:col-span-4 space-y-5">
                <div className="liquid-glass rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-medium text-white">Languages</h2>

                  {languages.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-6 text-center">No language data reported.</p>
                  ) : (
                    <>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06] gap-px">
                        {languages.map((lang, idx) => (
                          <div
                            key={lang.name}
                            style={{
                              width: `${Math.max(lang.percentage, 2)}%`,
                              backgroundColor: LANG_SHADES[idx % LANG_SHADES.length],
                            }}
                            title={`${lang.name}: ${lang.percentage}%`}
                          />
                        ))}
                      </div>

                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={languages} layout="vertical" margin={{ top: 0, right: 42, left: 0, bottom: 0 }}>
                            <XAxis type="number" domain={[0, 100]} hide />
                            <YAxis
                              type="category"
                              dataKey="name"
                              width={82}
                              tick={{ fill: '#d4d4d8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                              contentStyle={{
                                backgroundColor: 'rgba(18, 18, 24, 0.9)',
                                borderColor: 'rgba(255,255,255,0.14)',
                                fontSize: '12px',
                                borderRadius: '10px',
                                color: '#f4f4f5',
                              }}
                              formatter={(val) => [`${val}%`, 'Share']}
                            />
                            <Bar dataKey="percentage" radius={[0, 4, 4, 0]} barSize={12}>
                              {languages.map((entry, idx) => (
                                <Cell key={entry.name} fill={LANG_SHADES[idx % LANG_SHADES.length]} />
                              ))}
                              <LabelList
                                dataKey="percentage"
                                position="right"
                                formatter={(val) => `${val}%`}
                                style={{
                                  fill: '#a1a1aa',
                                  fontSize: 11,
                                  fontFamily: 'JetBrains Mono',
                                }}
                              />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </>
                  )}
                </div>

                {/* Health Snapshot */}
                <div className="liquid-glass rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-white">Code Health</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('quality')}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Details</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-2xl font-semibold text-white font-mono tabular-nums">{healthScore}</span>
                      <span className="text-xs font-mono text-zinc-400">/ 100</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.1] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white/85 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, healthScore))}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-xs font-mono">
                    {signalItems.map(([label, present]) => (
                      <div
                        key={label}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                          present
                            ? 'border-white/[0.16] bg-white/[0.07] text-zinc-100'
                            : 'border-white/[0.06] bg-white/[0.02] text-zinc-500'
                        }`}
                      >
                        {present ? (
                          <Check className="h-3 w-3 text-white shrink-0" />
                        ) : (
                          <Minus className="h-3 w-3 text-zinc-600 shrink-0" />
                        )}
                        <span className="truncate">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Dependencies Table */}
            <div className="liquid-glass rounded-2xl overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-zinc-400" />
                  <h2 className="text-sm font-medium text-white">Dependencies</h2>
                  <span className="text-xs font-mono text-zinc-400 tabular-nums">
                    {analysis.dependencies?.length ?? 0}
                  </span>
                </div>
                {analysis.dependencies?.length > 0 && (
                  <input
                    type="text"
                    value={depFilter}
                    onChange={(e) => setDepFilter(e.target.value)}
                    placeholder="Filter dependencies..."
                    className="w-full sm:w-64 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-white/30 focus:outline-none"
                  />
                )}
              </div>

              {filteredDeps.length === 0 ? (
                <div className="p-6 text-xs text-zinc-400">
                  {analysis.dependencies?.length === 0
                    ? 'No dependency manifests detected.'
                    : 'No dependencies match your filter.'}
                </div>
              ) : (
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#101016]/90 backdrop-blur-md border-b border-white/[0.08] text-zinc-400 font-mono">
                      <tr>
                        <th className="px-5 py-2.5 font-medium">Package</th>
                        <th className="px-5 py-2.5 font-medium">Version</th>
                        <th className="px-5 py-2.5 font-medium">Kind</th>
                        <th className="px-5 py-2.5 font-medium">Manifest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] font-mono">
                      {filteredDeps.map((dep, idx) => (
                        <tr key={`${dep.name}-${dep.source}-${idx}`} className="hover:bg-white/[0.04] transition-colors">
                          <td className="px-5 py-2 text-zinc-100">{dep.name}</td>
                          <td className="px-5 py-2 text-zinc-300">{dep.version || '—'}</td>
                          <td className="px-5 py-2">
                            <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-300">
                              {dep.kind}
                            </span>
                          </td>
                          <td className="px-5 py-2 text-zinc-400">{dep.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Architecture Tab */}
        {activeTab === 'architecture' && (
          <div key="architecture" className="animate-panel-enter">
            <ArchitectureGraph
              initialNodes={analysis.architecture?.nodes || []}
              initialEdges={analysis.architecture?.edges || []}
              pattern={analysis.architecture?.pattern}
            />
          </div>
        )}

        {/* Files Tab */}
        {activeTab === 'structure' && (
          <div key="structure" className="animate-panel-enter">
            <FolderTree
              root={analysis.folderStructure}
              fileCount={analysis.fileCount}
              directoryCount={analysis.directoryCount}
              truncated={analysis.treeTruncated}
            />
          </div>
        )}

        {/* Quality Tab */}
        {activeTab === 'quality' && (
          <div key="quality" className="animate-panel-enter space-y-5">
            <div className="liquid-glass rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-semibold text-white font-mono tabular-nums">{healthScore}</span>
                  <span className="text-sm text-zinc-400 font-mono">/ 100</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{analysis.codeHealth?.summary}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono shrink-0">
                {signalItems.map(([label, present]) => (
                  <div
                    key={label}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                      present
                        ? 'border-white/[0.16] bg-white/[0.07] text-white'
                        : 'border-white/[0.08] bg-white/[0.02] text-zinc-500'
                    }`}
                  >
                    {present ? (
                      <Check className="h-3.5 w-3.5 text-white shrink-0" />
                    ) : (
                      <Minus className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                    )}
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="liquid-glass rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <ShieldCheck className="h-4 w-4 text-zinc-300" />
                  <span>Strengths</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.strengths || []).map((item, i) => (
                    <li key={i} className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="liquid-glass rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <AlertTriangle className="h-4 w-4 text-zinc-300" />
                  <span>Observations</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.observations || []).map((item, i) => (
                    <li key={i} className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="liquid-glass rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <Lightbulb className="h-4 w-4 text-zinc-300" />
                  <span>Improvements</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.improvements || []).map((item, i) => (
                    <li key={i} className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* AI Assistant Tab */}
        {activeTab === 'chat' && (
          <div key="chat" className="animate-panel-enter">
            <ChatPanel analysisId={analysis._id} repoLabel={repoFullName} />
          </div>
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        analysisId={analysis._id}
        onAuthenticated={() => setJustSaved(true)}
      />

      {user && (
        <HistoryDrawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          activeId={analysis._id}
        />
      )}
    </div>
  );
}
