import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  FolderTree as FolderTreeIcon,
  GitBranch,
  GitFork,
  Layers,
  Lightbulb,
  Loader2,
  Maximize2,
  Package,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analysisApi } from '../api/client';
import { ArchitectureGraph } from '../components/ArchitectureGraph';
import { ChatPanel } from '../components/ChatPanel';
import { FolderTree } from '../components/FolderTree';
import { Navbar } from '../components/Navbar';

const LANG_COLORS = ['#10b981', '#3b82f6', '#06b6d4', '#8b5cf6', '#f59e0b', '#71717a'];

const TABS = [
  { id: 'overview', label: 'Overview', icon: FileCode2 },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'structure', label: 'Files & Tree', icon: FolderTreeIcon },
  { id: 'quality', label: 'Code Quality', icon: ShieldCheck },
  { id: 'chat', label: 'AI Assistant', icon: Bot },
];

export function AnalysisPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [depFilter, setDepFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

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
      navigate('/dashboard');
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
      <div className="min-h-screen bg-[#09090b] text-zinc-100">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 flex items-center justify-center gap-3 text-sm font-mono text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          Loading repository analysis...
        </div>
      </div>
    );
  }

  if (error && !analysis) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-4">
          <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <div className="rounded-lg border border-red-900/60 bg-red-950/30 p-6 text-sm text-red-300">{error}</div>
        </div>
      </div>
    );
  }

  const repoFullName = `${analysis.owner}/${analysis.repositoryName}`;
  const healthScore = analysis.codeHealth?.score ?? 0;
  const metrics = analysis.codeHealth?.metrics || {};
  const languages = (analysis.languages || []).slice(0, 6);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
        {/* Top bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Link to="/dashboard" className="inline-flex items-center gap-1 hover:text-zinc-200 transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" />
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-mono text-zinc-400">{repoFullName}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight font-mono text-zinc-100">{repoFullName}</h1>
              <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-[#111114] px-2 py-0.5 text-xs font-mono text-zinc-300">
                <GitBranch className="h-3 w-3 text-emerald-400" />
                {analysis.defaultBranch}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-[#111114] px-2 py-0.5 text-xs font-mono text-zinc-400">
                {analysis.analysisSource === 'llm' ? `AI (${analysis.llmModelUsed || 'LLM'})` : 'Static + Heuristic'}
              </span>
            </div>

            <p className="text-sm text-zinc-400 max-w-3xl">
              {analysis.description || 'No repository description provided on GitHub.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={analysis.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              to={`/analysis/${analysis._id}/chat`}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-3 py-1.5 text-xs font-medium text-blue-400 hover:border-blue-500/40 transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Full Chat View</span>
            </Link>
            <button
              type="button"
              onClick={handleReanalyze}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Re-analyze'}</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-red-900/60 hover:text-red-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-900/60 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Quick stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">PRIMARY LANG</div>
            <div className="mt-1 text-sm font-semibold text-zinc-100 truncate">{analysis.primaryLanguage || 'Unknown'}</div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">FILES / DIRS</div>
            <div className="mt-1 text-sm font-semibold text-zinc-100 font-mono">
              {analysis.fileCount} / {analysis.directoryCount}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">DEPENDENCIES</div>
            <div className="mt-1 text-sm font-semibold text-zinc-100 font-mono">{analysis.dependencies?.length ?? 0}</div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">STARS / FORKS</div>
            <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-zinc-100 font-mono">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-zinc-500" />
                {analysis.stars}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3.5 w-3.5 text-zinc-500" />
                {analysis.forks}
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">LICENSE</div>
            <div className="mt-1 text-sm font-semibold text-zinc-100 font-mono truncate">
              {analysis.license || 'Unspecified'}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-3.5">
            <div className="text-[11px] text-zinc-500 font-mono">CODE HEALTH</div>
            <div className="mt-1 text-sm font-semibold text-emerald-400 font-mono">{healthScore} / 100</div>
          </div>
        </div>

        {/* Section tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-800 pb-px">
          {TABS.map(({ id: tabId, label, icon: Icon }) => {
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-400 text-emerald-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Architecture Summary & Entry Points */}
              <div className="lg:col-span-2 rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-zinc-100">Architecture Overview</h2>
                  <span className="rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-mono text-blue-300">
                    {analysis.architecture?.pattern || 'Repository Structure'}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-zinc-300">
                  {analysis.architecture?.summary || 'No architecture summary available.'}
                </p>

                {analysis.architecture?.entryPoints?.length > 0 && (
                  <div>
                    <div className="text-xs font-mono text-zinc-500 mb-2">ENTRY POINTS</div>
                    <div className="flex flex-wrap gap-2">
                      {analysis.architecture.entryPoints.map((ep) => (
                        <span
                          key={ep}
                          className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1 text-xs font-mono text-emerald-300"
                        >
                          {ep}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.architecture?.keyModules?.length > 0 && (
                  <div className="pt-2 border-t border-zinc-800/80">
                    <div className="text-xs font-mono text-zinc-500 mb-2.5">KEY MODULES</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {analysis.architecture.keyModules.map((mod) => (
                        <div key={mod.path} className="rounded-md border border-zinc-800 bg-[#09090b] p-3">
                          <div className="text-xs font-mono text-zinc-200 truncate">{mod.path}</div>
                          <div className="mt-1 text-xs text-zinc-400">{mod.responsibility}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Languages Chart */}
              <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100 mb-1">Languages Detected</h2>
                  <p className="text-xs text-zinc-500 mb-4">Byte-weighted distribution across repository</p>
                </div>

                {languages.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-8 text-center">No language breakdown reported.</p>
                ) : (
                  <>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={languages} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                          <XAxis type="number" domain={[0, 100]} hide />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={85}
                            tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                            contentStyle={{
                              backgroundColor: '#09090b',
                              borderColor: '#27272a',
                              fontSize: '12px',
                              borderRadius: '6px',
                            }}
                            formatter={(val) => [`${val}%`, 'Share']}
                          />
                          <Bar dataKey="percentage" radius={[0, 4, 4, 0]} barSize={16}>
                            {languages.map((entry, idx) => (
                              <Cell key={entry.name} fill={LANG_COLORS[idx % LANG_COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-zinc-800 pt-3">
                      {languages.map((lang, idx) => (
                        <div key={lang.name} className="flex items-center justify-between text-xs font-mono">
                          <div className="flex items-center gap-2 text-zinc-300">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: LANG_COLORS[idx % LANG_COLORS.length] }}
                            />
                            <span>{lang.name}</span>
                          </div>
                          <span className="text-zinc-500">{lang.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Dependencies Section */}
            <div className="rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Important Dependencies ({analysis.dependencies?.length ?? 0})
                  </h2>
                </div>
                {analysis.dependencies?.length > 0 && (
                  <input
                    type="text"
                    value={depFilter}
                    onChange={(e) => setDepFilter(e.target.value)}
                    placeholder="Filter dependencies..."
                    className="w-full sm:w-64 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                  />
                )}
              </div>

              {filteredDeps.length === 0 ? (
                <div className="p-6 text-xs text-zinc-500">
                  {analysis.dependencies?.length === 0
                    ? 'No dependency manifests (package.json, requirements.txt, pyproject.toml, go.mod, Cargo.toml) detected.'
                    : 'No dependencies match your filter.'}
                </div>
              ) : (
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#0c0c0e] border-b border-zinc-800 text-zinc-500 font-mono">
                      <tr>
                        <th className="px-5 py-2.5 font-medium">Package</th>
                        <th className="px-5 py-2.5 font-medium">Version</th>
                        <th className="px-5 py-2.5 font-medium">Kind</th>
                        <th className="px-5 py-2.5 font-medium">Manifest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 font-mono">
                      {filteredDeps.map((dep, idx) => (
                        <tr key={`${dep.name}-${dep.source}-${idx}`} className="hover:bg-zinc-900/40">
                          <td className="px-5 py-2 text-zinc-200">{dep.name}</td>
                          <td className="px-5 py-2 text-emerald-400">{dep.version || '—'}</td>
                          <td className="px-5 py-2">
                            <span className="rounded border border-zinc-800 bg-[#09090b] px-1.5 py-0.5 text-[10px] text-zinc-400">
                              {dep.kind}
                            </span>
                          </td>
                          <td className="px-5 py-2 text-zinc-500">{dep.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-emerald-400">{analysis.architecture?.pattern}</div>
                <p className="text-sm text-zinc-300 mt-0.5">{analysis.architecture?.summary}</p>
              </div>
            </div>
            <ArchitectureGraph
              initialNodes={analysis.architecture?.nodes || []}
              initialEdges={analysis.architecture?.edges || []}
            />
          </div>
        )}

        {activeTab === 'structure' && (
          <FolderTree
            root={analysis.folderStructure}
            fileCount={analysis.fileCount}
            directoryCount={analysis.directoryCount}
            truncated={analysis.treeTruncated}
          />
        )}

        {activeTab === 'quality' && (
          <div className="space-y-6">
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-zinc-500">OVERALL CODE HEALTH</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold text-emerald-400 font-mono">{healthScore}</span>
                  <span className="text-sm text-zinc-500 font-mono">/ 100</span>
                </div>
                <p className="mt-1 text-sm text-zinc-300">{analysis.codeHealth?.summary}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono shrink-0">
                {[
                  ['README', metrics.hasReadme],
                  ['Tests', metrics.hasTests],
                  ['Linter', metrics.hasLinting],
                  ['CI/CD', metrics.hasCiCd],
                  ['Docker', metrics.hasDocker],
                  ['.env.example', metrics.hasEnvExample],
                ].map(([label, present]) => (
                  <div
                    key={label}
                    className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 ${
                      present
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-zinc-800 bg-[#09090b] text-zinc-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Strengths</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.strengths || []).map((item, i) => (
                    <li key={i} className="rounded bg-[#09090b] border border-zinc-800/80 p-2.5">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Code-Quality Observations</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.observations || []).map((item, i) => (
                    <li key={i} className="rounded bg-[#09090b] border border-zinc-800/80 p-2.5">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
                  <Lightbulb className="h-4 w-4" />
                  <span>Potential Improvements</span>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  {(analysis.codeHealth?.improvements || []).map((item, i) => (
                    <li key={i} className="rounded bg-[#09090b] border border-zinc-800/80 p-2.5">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && <ChatPanel analysisId={analysis._id} repoLabel={repoFullName} />}
      </main>
    </div>
  );
}
