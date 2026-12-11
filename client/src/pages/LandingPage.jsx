import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Code2, GitBranch, Layers, ShieldCheck, Terminal } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: Code2,
    title: 'Repository Anatomy',
    desc: 'Language distribution, file counts, dependency manifests, and searchable tree.',
  },
  {
    icon: Layers,
    title: 'Architecture Map',
    desc: 'Interactive node graph mapping directories, entry points, and module imports.',
  },
  {
    icon: ShieldCheck,
    title: 'Code Health',
    desc: 'Automated signal checks, structural observations, and actionable improvements.',
  },
  {
    icon: Bot,
    title: 'Codebase Assistant',
    desc: 'Ask questions about routing, auth, and data flow grounded in real repo files.',
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-black text-neutral-100 flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-24 pb-20">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.1]">
              Understand unfamiliar GitHub repositories without reading every file.
            </h1>

            <p className="mt-5 text-base text-neutral-400 leading-relaxed max-w-xl">
              Paste any public GitHub URL to map its structure, dependencies, architecture graph, and query the codebase directly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-black hover:bg-neutral-200 transition-colors"
              >
                <span>{user ? 'Open Dashboard' : 'Start Analyzing'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-[#0a0a0a] px-4 py-2.5 text-sm font-medium text-neutral-200 hover:border-white/25 hover:text-white transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          {/* Minimal terminal preview */}
          <div className="mt-16 rounded-xl border border-white/[0.08] bg-[#0a0a0a] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5 bg-black">
              <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
                <Terminal className="h-3.5 w-3.5 text-neutral-500" />
                <span>gitlyze https://github.com/expressjs/express</span>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">200 OK</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] text-xs font-mono">
              <div className="p-4 space-y-1">
                <div className="text-neutral-500">Structure</div>
                <div className="text-neutral-200">lib/ · test/ · examples/</div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-neutral-500">Architecture</div>
                <div className="text-neutral-200">Entry points, layers, module edges</div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-neutral-500">Assistant</div>
                <div className="text-neutral-200">Cites lib/application.js, lib/express.js</div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.08]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden">
              {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="bg-[#0a0a0a] p-6 hover:bg-[#0f0f0f] transition-colors">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] bg-black text-white mb-4">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-medium text-white">{title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-400">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08] py-6 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl flex items-center justify-between text-xs text-neutral-500">
          <div className="flex items-center gap-2 font-mono">
            <GitBranch className="h-3.5 w-3.5 text-neutral-400" />
            <span>GitLyze</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
