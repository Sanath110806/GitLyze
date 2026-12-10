import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Code2, GitBranch, Layers, ShieldCheck, Terminal } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: Code2,
    title: 'Repository Anatomy',
    desc: 'Inspect language breakdowns, file & directory counts, manifests, and hierarchical structure in seconds.',
  },
  {
    icon: Layers,
    title: 'Interactive Architecture Map',
    desc: 'Explore directories, core modules, and inferred component relationships with React Flow.',
  },
  {
    icon: ShieldCheck,
    title: 'Code Health & Improvements',
    desc: 'Surface testing, documentation, tooling gaps, and concrete refactoring suggestions.',
  },
  {
    icon: Bot,
    title: 'Grounded AI Assistant',
    desc: 'Ask contextual questions about auth, database wiring, and request flow backed by real repo files.',
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-20 pb-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-[#111114] px-3 py-1 text-xs font-mono text-zinc-400 mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              MERN + GitHub REST API + AI Codebase Intelligence
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-100 leading-[1.12]">
              Understand unfamiliar GitHub repositories without reading every file.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl">
              Paste any public GitHub repository URL. GitLyze maps its directory hierarchy, dependencies,
              language distribution, and architecture graph—then lets you interrogate the codebase with a
              context-grounded AI assistant.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2.5 text-sm font-medium text-zinc-950 hover:bg-emerald-400 transition-colors"
              >
                <span>{user ? 'Open Dashboard' : 'Start Analyzing'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-[#111114] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900 transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          {/* Terminal preview strip */}
          <div className="mt-14 rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 bg-[#0c0c0e]">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                <span>gitlyze analyze https://github.com/expressjs/express</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-400">READY</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-800 text-xs font-mono">
              <div className="p-4 space-y-1.5">
                <div className="text-zinc-500 uppercase tracking-wider text-[10px]">Structure</div>
                <div className="text-zinc-200">lib/ • test/ • examples/</div>
                <div className="text-zinc-500">Tree parsed, dependencies extracted</div>
              </div>
              <div className="p-4 space-y-1.5">
                <div className="text-zinc-500 uppercase tracking-wider text-[10px]">Architecture</div>
                <div className="text-zinc-200">Interactive React Flow Node Map</div>
                <div className="text-zinc-500">Entry points, layers, module edges</div>
              </div>
              <div className="p-4 space-y-1.5">
                <div className="text-zinc-500 uppercase tracking-wider text-[10px]">Codebase Q&amp;A</div>
                <div className="text-zinc-200">&quot;Where is middleware registered?&quot;</div>
                <div className="text-emerald-400">Cites lib/application.js, lib/express.js</div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-800/80 bg-[#0b0b0e]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
            <h2 className="text-lg font-semibold text-zinc-100 mb-8">Built for developer workflows</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-lg border border-zinc-800 bg-[#111114] p-5 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-emerald-400 mb-4">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-medium text-zinc-100">{title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-6 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <div className="flex items-center gap-2 font-mono">
            <GitBranch className="h-3.5 w-3.5 text-emerald-500" />
            <span>GitLyze</span>
          </div>
          <span>Analyze public GitHub repositories with clarity.</span>
        </div>
      </footer>
    </div>
  );
}
