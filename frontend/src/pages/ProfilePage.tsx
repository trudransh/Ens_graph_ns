import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { resolveENSProfile, truncateAddress, resolveIpfsUrl, type ENSProfile } from "../lib/ens";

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

    setAvatarFailed(false);
    load();
    return () => { cancelled = true; };
  }, [ensName]);

  async function copyAddress() {
    if (!profile?.address) return;
    await navigator.clipboard.writeText(profile.address);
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
    { key: "com.twitter" as const, label: "Twitter", prefix: "https://x.com/" },
    { key: "com.github" as const, label: "GitHub", prefix: "https://github.com/" },
    { key: "com.discord" as const, label: "Discord", prefix: "" },
    { key: "org.telegram" as const, label: "Telegram", prefix: "https://t.me/" },
    { key: "com.reddit" as const, label: "Reddit", prefix: "https://reddit.com/u/" },
    { key: "com.linkedin" as const, label: "LinkedIn", prefix: "https://linkedin.com/in/" },
    { key: "com.instagram" as const, label: "Instagram", prefix: "https://instagram.com/" },
    { key: "com.youtube" as const, label: "YouTube", prefix: "https://youtube.com/@" },
    { key: "io.keybase" as const, label: "Keybase", prefix: "https://keybase.io/" },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      {profile.records.header && (
        <div className="w-full h-48 rounded-2xl overflow-hidden mb-[-3rem] relative">
          <img
            src={resolveIpfsUrl(profile.records.header)}
            alt="Banner"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent" />
        </div>
      )}

      <div className={`flex flex-col items-center ${profile.records.header ? "relative z-10" : ""}`}>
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

        <div className="mt-4 text-center space-y-2">
          <h1 className="text-3xl font-bold">
            {profile.records.display || profile.name}
          </h1>
          {profile.records.display && (
            <p className="text-text-muted font-mono text-sm">{profile.name}</p>
          )}
          {profile.records.description && (
            <p className="text-text-secondary max-w-md mt-2">
              {profile.records.description}
            </p>
          )}
        </div>

        {profile.address && (
          <button
            onClick={copyAddress}
            className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg glass glass-hover
                       text-sm font-mono text-text-secondary hover:text-text-primary
                       transition-all cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-success" />
            {truncateAddress(profile.address)}
            <span className="text-xs text-text-muted ml-1">
              {copied ? "Copied!" : "Copy"}
            </span>
          </button>
        )}

        <div className="flex flex-wrap justify-center gap-3 mt-6">
          {socialLinks.map(({ key, label, prefix }) => {
            const value = profile.records[key];
            if (!value) return null;
            const href = prefix ? `${prefix}${value.replace("@", "")}` : undefined;
            return (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg glass glass-hover
                           text-sm text-text-secondary hover:text-accent transition-all"
              >
                <SocialIcon platform={label} />
                <span>{value.replace("@", "")}</span>
              </a>
            );
          })}
        </div>

        <div className="mt-8 w-full space-y-3">
          {profile.records.url && (
            <InfoRow label="Website">
              <a
                href={profile.records.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                {profile.records.url}
              </a>
            </InfoRow>
          )}
          {profile.records.email && (
            <InfoRow label="Email">
              <a
                href={`mailto:${profile.records.email}`}
                className="text-accent hover:underline"
              >
                {profile.records.email}
              </a>
            </InfoRow>
          )}
          {profile.records.location && (
            <InfoRow label="Location">
              <span className="text-text-secondary">{profile.records.location}</span>
            </InfoRow>
          )}
          {profile.records.keywords && (
            <InfoRow label="Keywords">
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
            </InfoRow>
          )}
          {profile.records.phone && (
            <InfoRow label="Phone">
              <a href={`tel:${profile.records.phone}`} className="text-accent hover:underline">
                {profile.records.phone}
              </a>
            </InfoRow>
          )}
          {profile.records.notice && (
            <InfoRow label="Notice">
              <span className="text-text-secondary">{profile.records.notice}</span>
            </InfoRow>
          )}
          {profile.address && (
            <InfoRow label="Full Address">
              <span className="font-mono text-xs text-text-muted break-all">
                {profile.address}
              </span>
            </InfoRow>
          )}
          {profile.rawAvatar && (
            <InfoRow label="Avatar Record">
              <span className="font-mono text-xs text-text-muted break-all">
                {profile.rawAvatar}
              </span>
            </InfoRow>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-xl glass">
      <span className="text-sm font-medium text-text-muted w-28 shrink-0">
        {label}
      </span>
      <div className="flex-1 text-sm">{children}</div>
    </div>
  );
}

function SocialIcon({ platform }: { platform: string }) {
  const icons: Record<string, string> = {
    Twitter: "𝕏",
    GitHub: "⌨",
    Discord: "💬",
    Telegram: "✈",
    Reddit: "📡",
    LinkedIn: "💼",
    Instagram: "📷",
    YouTube: "▶",
    Keybase: "🔑",
  };
  return <span className="text-base">{icons[platform] ?? "🔗"}</span>;
}

function ProfileSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 animate-pulse">
      <div className="flex flex-col items-center">
        <div className="w-28 h-28 rounded-full bg-surface-overlay" />
        <div className="mt-4 h-8 w-48 rounded-lg bg-surface-overlay" />
        <div className="mt-2 h-4 w-64 rounded bg-surface-overlay" />
        <div className="mt-4 h-10 w-44 rounded-lg bg-surface-overlay" />
        <div className="flex gap-3 mt-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 w-32 rounded-lg bg-surface-overlay" />
          ))}
        </div>
        <div className="mt-8 w-full space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-surface-overlay" />
          ))}
        </div>
      </div>
    </div>
  );
}
