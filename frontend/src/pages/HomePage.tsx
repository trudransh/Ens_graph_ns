import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isValidENSName } from "../lib/ens";

export function HomePage() {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return;

    if (!isValidENSName(trimmed)) {
      setError("Please enter a valid ENS name (e.g. vitalik.eth)");
      return;
    }
    setError("");
    navigate(`/profile/${trimmed}`);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
      <div className="max-w-xl w-full text-center space-y-8">
        <div className="space-y-3">
          <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
            ENS Social Network
          </h1>
          <p className="text-text-secondary text-lg">
            Explore Ethereum Name Service profiles and visualize social
            connections on-chain.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setError("");
              }}
              placeholder="Enter an ENS name (e.g. vitalik.eth)"
              className="w-full h-14 px-5 pr-28 rounded-xl bg-surface-raised border border-border
                         text-text-primary placeholder-text-muted text-lg
                         focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary
                         transition-all"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 h-10 rounded-lg
                         bg-primary hover:bg-primary-hover text-white font-medium text-sm
                         transition-colors"
            >
              Lookup
            </button>
          </div>
          {error && <p className="text-error text-sm">{error}</p>}
        </form>

        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <span className="text-text-muted">Try:</span>
          {["vitalik.eth", "nick.eth", "brantly.eth"].map((name) => (
            <button
              key={name}
              onClick={() => navigate(`/profile/${name}`)}
              className="px-3 py-1 rounded-full bg-surface-overlay text-text-secondary
                         hover:text-accent hover:bg-surface-overlay/80 border border-border
                         transition-colors cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
