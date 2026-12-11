import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GitBranch, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.1] bg-[#0a0a0d]/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.16] bg-gradient-to-b from-zinc-800 to-zinc-950 text-white shadow-sm transition-all group-hover:border-white/35 group-hover:scale-105">
            <GitBranch className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white transition-colors group-hover:text-zinc-200">
            GitLyze
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-1.5">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive('/dashboard')
                    ? 'bg-gradient-to-b from-white/[0.14] to-white/[0.06] text-white border border-white/[0.12]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/settings"
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive('/settings')
                    ? 'bg-gradient-to-b from-white/[0.14] to-white/[0.06] text-white border border-white/[0.12]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
              <div className="mx-1.5 h-4 w-px bg-white/[0.1] hidden sm:block" />
              <span className="hidden md:inline-flex items-center px-2 text-xs text-zinc-400 font-mono">
                {user.name}
              </span>
              <button
                onClick={handleLogout}
                type="button"
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-gradient-to-b from-white to-zinc-200 px-3.5 py-1.5 text-xs font-medium text-zinc-950 hover:from-white hover:to-white transition-all"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
