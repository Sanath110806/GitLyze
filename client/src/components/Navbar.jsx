import { Link } from 'react-router-dom';
import { GitLyzeLogo } from './GitLyzeLogo';

export function Navbar() {
  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,780px)] animate-fade-up">
      <div className="liquid-glass-island flex h-12 items-center justify-between rounded-full px-4 sm:px-5">
        <Link to="/" className="flex items-center gap-2.5 group">
          <GitLyzeLogo className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
          <span className="text-sm font-semibold tracking-tight text-white">
            GitLyze
          </span>
        </Link>

        <span className="text-xs sm:text-sm font-medium text-zinc-200 tracking-tight pr-1">
          Hello!
        </span>
      </div>
    </header>
  );
}
