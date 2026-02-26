import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  resolveENSProfile,
  truncateAddress,
  resolveIpfsUrl,
  decodeContentHash,
  type ENSProfile,
} from "../lib/ens";

type LoadingState = "loading" | "success" | "not-found" | "error";

export function ProfilePage() {
  const { ensName } = useParams<{ ensName: string }>();
  const [profile, setProfile] = useState<ENSProfile | null>(null);
  const [state, setState] = useState<LoadingState>("loading");
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (!ensName) return;
    let cancelled = false;

    async function load() {
      setState("loading");
      setAvatarFailed(false);
      try {
        const result = await resolveENSProfile(ensName!);
        if (cancelled) return;
        if (result) {
          setProfile(result);
          setState("success");
        } else {
          setState("not-found");
        }
      } catch (err) {
        if (cancelled) return;
        console.error("ENS resolution failed:", err);
        setState("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [ensName]);

  async function copyToClipboard(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (state === "loading") return <ProfileSkeleton />;

  if (state === "not-found") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-20 h-20 rounded-full bg-surface-overlay flex items-center justify-center text-4xl">
          ?
        </div>
        <h2 className="text-2xl font-semibold">ENS Name Not Found</h2>
        <p className="text-text-secondary">
          <span className="font-mono text-accent">{ensName}</span> doesn&apos;t
          resolve to any address.
        </p>
        <Link
          to="/"
          className="mt-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm transition-colors"
        >
          Search Again
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-20 h-20 rounded-full bg-error/10 flex items-center justify-center text-4xl">
          !
        </div>
        <h2 className="text-2xl font-semibold text-error">Resolution Error</h2>
        <p className="text-text-secondary">
          Something went wrong resolving{" "}
          <span className="font-mono text-accent">{ensName}</span>.
        </p>
        <Link
          to="/"
          className="mt-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm transition-colors"
        >
          Try Again
        </Link>
      </div>
    );
  }

  if (!profile) return null;

  const socialLinks = [
    { key: "com.twitter" as const, label: "Twitter", prefix: "https://x.com/", icon: "𝕏" },
    { key: "com.github" as const, label: "GitHub", prefix: "https://github.com/", icon: "⌨" },
    { key: "com.discord" as const, label: "Discord", prefix: "", icon: "💬" },
    { key: "org.telegram" as const, label: "Telegram", prefix: "https://t.me/", icon: "✈" },
    { key: "com.reddit" as const, label: "Reddit", prefix: "https://reddit.com/u/", icon: "📡" },
    { key: "com.linkedin" as const, label: "LinkedIn", prefix: "https://linkedin.com/in/", icon: "💼" },
    { key: "com.instagram" as const, label: "Instagram", prefix: "https://instagram.com/", icon: "📷" },
    { key: "com.youtube" as const, label: "YouTube", prefix: "https://youtube.com/@", icon: "▶" },
    { key: "io.keybase" as const, label: "Keybase", prefix: "https://keybase.io/", icon: "🔑" },
  ];

  const activeSocials = socialLinks.filter((s) => profile.records[s.key]);

  const otherRecords: Array<{ label: string; value: string }> = [];
  if (profile.rawAvatar) otherRecords.push({ label: "avatar", value: profile.rawAvatar });
  if (profile.contentHash) {
    const decoded = decodeContentHash(profile.contentHash);
    otherRecords.push({ label: "contenthash", value: decoded || profile.contentHash });
  }
  if (profile.records["eth.ens.delegate"]) {
    otherRecords.push({ label: "eth.ens.delegate", value: profile.records["eth.ens.delegate"] });
  }

  const expiryDate = profile.expiry
    ? new Date(profile.expiry * 1000).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* --- Profile Header --- */}
      <div className="glass rounded-2xl p-6">
        {profile.records.header && (
          <div className="w-full h-40 rounded-xl overflow-hidden mb-[-2rem] relative">
            <img
              src={resolveIpfsUrl(profile.records.header)}
              alt="Banner"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>
        )}

        <div
          className={`flex flex-col items-center ${profile.records.header ? "relative z-10" : ""}`}
        >
          <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-glass-border bg-surface-overlay shadow-xl shadow-black/20">
            {profile.avatar && !avatarFailed ? (
              <img
                src={profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-3xl font-bold">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="mt-4 text-center space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">
              {profile.records.display || profile.name}
            </h1>
            {profile.records.display && (
              <p className="text-text-muted font-mono text-sm">{profile.name}</p>
            )}
            {profile.records.description && (
              <p className="text-text-secondary max-w-md mt-1">
                {profile.records.description}
              </p>
            )}
            {profile.records.url && (
              <a
                href={profile.records.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent text-sm hover:underline inline-block mt-1"
              >
                {profile.records.url}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* --- Accounts --- */}
      {(activeSocials.length > 0 || profile.records.email) && (
        <Section title="Accounts">
          <div className="flex flex-wrap gap-2">
            {activeSocials.map(({ key, prefix, icon }) => {
              const value = profile.records[key]!;
              const display = value.replace(/^@/, "");
              const href = prefix ? `${prefix}${display}` : undefined;
              return (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass glass-hover
                             text-sm text-text-secondary hover:text-accent transition-all"
                >
                  <span>{icon}</span>
                  <span>@{display}</span>
                  {href && <span className="text-text-muted text-xs">↗</span>}
                </a>
              );
            })}
            {profile.records.email && (
              <a
                href={`mailto:${profile.records.email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass glass-hover
                           text-sm text-text-secondary hover:text-accent transition-all"
              >
                <span>✉</span>
                <span>{profile.records.email}</span>
              </a>
            )}
          </div>
        </Section>
      )}

      {/* --- Addresses --- */}
      {profile.address && (
        <Section title="Addresses">
          <div className="flex items-center gap-2">
            <span className="text-accent text-sm font-medium">ETH</span>
            <button
              onClick={() => copyToClipboard(profile.address!)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg glass glass-hover
                         text-sm font-mono text-text-secondary hover:text-text-primary transition-all cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-success" />
              {truncateAddress(profile.address)}
              <span className="text-xs text-text-muted">
                {copied ? "Copied!" : "⧉"}
              </span>
            </button>
          </div>
        </Section>
      )}

      {/* --- Other Records --- */}
      {(otherRecords.length > 0 ||
        profile.records.location ||
        profile.records.keywords ||
        profile.records.notice ||
        profile.records.phone) && (
        <Section title="Other Records">
          <div className="space-y-2">
            {otherRecords.map(({ label, value }) => {
              const isLink =
                value.startsWith("http://") || value.startsWith("https://");
              return (
                <RecordRow key={label} label={label}>
                  {isLink ? (
                    <a
                      href={value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline text-xs break-all"
                    >
                      {value.length > 60 ? `${value.slice(0, 57)}...` : value}{" "}
                      <span className="text-text-muted">↗</span>
                    </a>
                  ) : (
                    <span className="font-mono text-xs text-text-muted break-all">
                      {value.length > 80 ? `${value.slice(0, 77)}...` : value}
                    </span>
                  )}
                </RecordRow>
              );
            })}
            {profile.records.location && (
              <RecordRow label="location">
                <span className="text-text-secondary text-xs">
                  {profile.records.location}
                </span>
              </RecordRow>
            )}
            {profile.records.phone && (
              <RecordRow label="phone">
                <a
                  href={`tel:${profile.records.phone}`}
                  className="text-accent hover:underline text-xs"
                >
                  {profile.records.phone}
                </a>
              </RecordRow>
            )}
            {profile.records.keywords && (
              <RecordRow label="keywords">
                <div className="flex flex-wrap gap-1.5">
                  {profile.records.keywords.split(",").map((kw) => (
                    <span
                      key={kw.trim()}
                      className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs"
                    >
                      {kw.trim()}
                    </span>
                  ))}
                </div>
              </RecordRow>
            )}
            {profile.records.notice && (
              <RecordRow label="notice">
                <span className="text-text-secondary text-xs">
                  {profile.records.notice}
                </span>
              </RecordRow>
            )}
            {!profile.contentHash && otherRecords.every((r) => r.label !== "contenthash") && (
              <p className="text-text-muted text-xs">No Content Hash</p>
            )}
          </div>
        </Section>
      )}

      {/* --- Ownership --- */}
      {(profile.owner || profile.registrant || profile.expiry) && (
        <Section title="Ownership">
          <div className="flex flex-wrap gap-2">
            {profile.registrant && (
              <OwnershipPill label="owner" value={truncateAddress(profile.registrant)} />
            )}
            {profile.owner && (
              <OwnershipPill label="manager" value={truncateAddress(profile.owner)} />
            )}
            {expiryDate && <OwnershipPill label="expiry" value={expiryDate} />}
            {profile.parent && <OwnershipPill label="parent" value={profile.parent} />}
          </div>
          {profile.resolverAddress && (
            <p className="text-text-muted text-xs mt-3 font-mono">
              Resolver: {truncateAddress(profile.resolverAddress)}
            </p>
          )}
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="text-accent text-xs font-semibold uppercase tracking-wider mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

function RecordRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.03] transition-colors">
      <span className="text-text-muted text-xs font-mono w-32 shrink-0 pt-0.5">
        {label}
      </span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function OwnershipPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg glass text-sm">
      <span className="text-text-muted text-xs">{label}</span>
      <span className="font-medium text-text-primary">{value}</span>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col items-center">
          <div className="w-28 h-28 rounded-full bg-surface-overlay" />
          <div className="mt-4 h-8 w-48 rounded-lg bg-surface-overlay" />
          <div className="mt-2 h-4 w-64 rounded bg-surface-overlay" />
          <div className="mt-3 h-4 w-40 rounded bg-surface-overlay" />
        </div>
      </div>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="glass rounded-2xl p-5">
          <div className="h-3 w-20 rounded bg-surface-overlay mb-3" />
          <div className="h-8 rounded-lg bg-surface-overlay" />
        </div>
      ))}
    </div>
  );
}
