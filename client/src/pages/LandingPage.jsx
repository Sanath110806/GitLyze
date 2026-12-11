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

const TRUSTED_COMPANIES = [
  {
    name: 'Apple',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.68-.82 1.14-1.97 1.01-3.11-.98.04-2.17.65-2.87 1.47-.62.72-1.17 1.88-1.02 3 1.09.08 2.2-.55 2.88-1.36" />
      </svg>
    ),
  },
  {
    name: 'Google',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z" />
      </svg>
    ),
  },
  {
    name: 'Microsoft',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M2 2h9.2v9.2H2V2zm10.8 0H22v9.2h-9.2V2zM2 12.8h9.2V22H2v-9.2zm10.8 0H22V22h-9.2v-9.2z" />
      </svg>
    ),
  },
  {
    name: 'OpenAI',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z" />
      </svg>
    ),
  },
  {
    name: 'Palantir',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M12 2.5a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5Zm0 2.6a3.65 3.65 0 1 1 0 7.3 3.65 3.65 0 0 1 0-7.3Zm-7.6 12.25 7.6 3.7 7.6-3.7v2.75l-7.6 3.65-7.6-3.65v-2.75Z" />
      </svg>
    ),
  },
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

      <footer
        style={{ animationDelay: '320ms' }}
        className="animate-fade-up px-4 sm:px-6 pb-10 pt-2"
      >
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs sm:text-sm font-medium text-zinc-400">
            Trusted by people who trust
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-9 gap-y-4 sm:gap-x-12">
            {TRUSTED_COMPANIES.map(({ name, icon }) => (
              <div
                key={name}
                className="group inline-flex items-center gap-2.5 text-zinc-400 transition-all duration-200 hover:text-zinc-100 hover:-translate-y-0.5"
              >
                <span className="text-zinc-400 transition-colors duration-200 group-hover:text-white">
                  {icon}
                </span>
                <span className="text-base sm:text-lg font-semibold tracking-tight">
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
