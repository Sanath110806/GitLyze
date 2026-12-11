import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const HEADLINE_WORDS = [
  'Understand',
  'unfamiliar',
  'GitHub',
  'repositories',
  'without',
  'reading',
  'every',
  'file.',
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen text-zinc-100 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="animate-fade-up text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.1] text-zinc-200">
            {HEADLINE_WORDS.map((word, index) => (
              <span key={`${word}-${index}`}>
                <span className="hero-word bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent hover:text-white">
                  {word}
                </span>
                {index < HEADLINE_WORDS.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h1>

          <p
            style={{ animationDelay: '120ms' }}
            className="animate-fade-up mx-auto mt-6 max-w-xl text-sm sm:text-base text-zinc-400 leading-relaxed transition-colors duration-300 hover:text-zinc-200"
          >
            Paste any public GitHub URL to map structure, dependencies, architecture, and query the codebase directly.
          </p>

          <div
            style={{ animationDelay: '220ms' }}
            className="animate-fade-up mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              to={user ? '/dashboard' : '/register'}
              className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-white to-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-950 shadow-[0_1px_20px_rgba(255,255,255,0.12)] hover:from-white hover:to-white hover:shadow-[0_1px_28px_rgba(255,255,255,0.22)] transition-all duration-200"
            >
              <span>{user ? 'Open Dashboard' : 'Start Analyzing'}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>

            {!user && (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-gradient-to-b from-zinc-800/70 to-zinc-950/80 backdrop-blur-md px-5 py-2.5 text-sm font-medium text-zinc-200 hover:border-white/30 hover:text-white transition-all duration-200"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
