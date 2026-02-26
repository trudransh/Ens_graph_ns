import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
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

  const sampleNames = ["vitalik.eth", "nick.eth", "deepak.eth", "paradigm.eth"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4"
    >
      <div className="max-w-2xl w-full text-center space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="space-y-4"
        >
          <h1 className="text-6xl font-bold tracking-tight bg-gradient-to-r from-primary via-accent to-[#a855f7] bg-clip-text text-transparent">
            ENS Social Network
          </h1>
          <p className="text-text-secondary text-lg max-w-md mx-auto">
            Explore Ethereum Name Service profiles and visualize social
            connections on-chain.
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
          className="space-y-3"
        >
          <div className="relative group">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/20 to-[#a855f7]/20 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative flex items-center">
              <Search
                size={20}
                className="absolute left-5 text-text-muted pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setError("");
                }}
                placeholder="Search any ENS name..."
                className="w-full h-16 pl-13 pr-32 rounded-2xl glass text-text-primary
                           placeholder-text-muted text-lg glow-ring transition-all"
                autoFocus
              />
              <button
                type="submit"
                className="absolute right-2.5 px-6 h-11 rounded-xl
                           bg-primary hover:bg-primary-hover text-white font-medium text-sm
                           transition-all hover:shadow-lg hover:shadow-primary/25 cursor-pointer"
              >
                Lookup
              </button>
            </div>
          </div>
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-error text-sm"
            >
              {error}
            </motion.p>
          )}
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.4 }}
          className="flex flex-wrap justify-center gap-2 text-sm"
        >
          <span className="text-text-muted py-1">Try:</span>
          {sampleNames.map((name, i) => (
            <motion.button
              key={name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.07, duration: 0.3 }}
              onClick={() => navigate(`/profile/${name}`)}
              className="px-4 py-1.5 rounded-full glass glass-hover text-text-secondary
                         hover:text-accent transition-all cursor-pointer"
            >
              {name}
            </motion.button>
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}
