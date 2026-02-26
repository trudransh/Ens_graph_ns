import { Link, Outlet, useLocation } from "react-router-dom";
import { Search, Share2 } from "lucide-react";

export function Layout() {
  const location = useLocation();

  const links = [
    { to: "/", label: "Search", icon: Search, match: "/" },
    { to: "/graph", label: "Graph", icon: Share2, match: "/graph" },
  ];

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Glow blobs */}
      <div
        className="glow-blob"
        style={{
          width: 600,
          height: 600,
          top: "-10%",
          left: "-5%",
          background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
        }}
      />
      <div
        className="glow-blob"
        style={{
          width: 500,
          height: 500,
          bottom: "10%",
          right: "-8%",
          background: "radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)",
        }}
      />
      <div
        className="glow-blob"
        style={{
          width: 400,
          height: 400,
          top: "50%",
          left: "40%",
          background: "radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)",
        }}
      />

      {/* Floating pill nav */}
      <nav className="fixed top-4 left-1/2 -translate-x-1/2 z-50 glass rounded-full px-2 py-1.5 flex items-center gap-1">
        <Link
          to="/"
          className="px-4 py-1.5 text-sm font-semibold text-text-primary hover:text-accent transition-colors"
        >
          ENS Social
        </Link>
        <div className="w-px h-4 bg-white/10" />
        {links.map(({ to, label, icon: Icon, match }) => {
          const active = location.pathname === match ||
            (match === "/" && location.pathname.startsWith("/profile"));
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${
                active
                  ? "bg-white/10 text-white font-medium"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              <Icon size={14} />
              {label}
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 pt-16 relative z-10">
        <Outlet />
      </main>
    </div>
  );
}
