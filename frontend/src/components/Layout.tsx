import { Link, Outlet } from "react-router-dom";

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-glass-border bg-white/[0.03] backdrop-blur-xl sticky top-0 z-50">
        <nav className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="text-lg font-semibold text-text-primary hover:text-accent transition-colors"
          >
            ENS Social
          </Link>
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="text-sm text-text-secondary hover:text-text-primary transition-colors"
            >
              Search
            </Link>
            <Link
              to="/graph"
              className="text-sm text-text-secondary hover:text-text-primary transition-colors"
            >
              Network Graph
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
