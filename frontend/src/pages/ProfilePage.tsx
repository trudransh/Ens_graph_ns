import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Twitter,
  Github,
  MessageCircle,
  Send,
  Mail,
  Globe,
  MapPin,
  Phone,
  Copy,
  Check,
  ExternalLink,
  Key,
  ArrowLeft,
  Calendar,
  Shield,
  User,
  Hash,
} from "lucide-react";
import {
  resolveENSProfile,
  truncateAddress,
  resolveIpfsUrl,
  decodeContentHash,
  type ENSProfile,
} from "../lib/ens";

type LoadingState = "loading" | "success" | "not-found" | "error";

const SocialIcons: Record<string, typeof Twitter> = {
  "com.twitter": Twitter,
  "com.github": Github,
  "com.discord": MessageCircle,
  "org.telegram": Send,
  "com.reddit": Hash,
  "com.linkedin": Globe,
  "com.instagram": Globe,
  "com.youtube": Globe,
  "io.keybase": Key,
};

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
    toast.success("Address copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  if (state === "loading") return <ProfileSkeleton />;

  if (state === "not-found") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center min-h-[60vh] gap-4"
      >
        <div className="w-20 h-20 rounded-full glass flex items-center justify-center text-4xl text-text-muted">
          ?
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">
          ENS Name Not Found
        </h2>
        <p className="text-text-secondary">
          <span className="font-mono text-accent">{ensName}</span> doesn&apos;t
          resolve to any address.
        </p>
        <Link
          to="/"
          className="mt-2 flex items-center gap-2 px-4 py-2 rounded-xl glass glass-hover text-sm text-text-secondary hover:text-white transition-all"
        >
          <ArrowLeft size={14} /> Search Again
        </Link>
      </motion.div>
    );
  }

  if (state === "error") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center min-h-[60vh] gap-4"
      >
        <div className="w-20 h-20 rounded-full bg-error/10 flex items-center justify-center text-4xl text-error">
          !
        </div>
        <h2 className="text-2xl font-semibold text-error tracking-tight">
          Resolution Error
        </h2>
        <p className="text-text-secondary">
          Something went wrong resolving{" "}
          <span className="font-mono text-accent">{ensName}</span>.
        </p>
        <Link
          to="/"
          className="mt-2 flex items-center gap-2 px-4 py-2 rounded-xl glass glass-hover text-sm text-text-secondary hover:text-white transition-all"
        >
          <ArrowLeft size={14} /> Try Again
        </Link>
      </motion.div>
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

  const activeSocials = socialLinks.filter((s) => profile.records[s.key]);

  const otherRecords: Array<{ label: string; value: string }> = [];
  if (profile.rawAvatar)
    otherRecords.push({ label: "avatar", value: profile.rawAvatar });
  if (profile.contentHash) {
    const decoded = decodeContentHash(profile.contentHash);
    otherRecords.push({
      label: "contenthash",
      value: decoded || profile.contentHash,
    });
  }
  if (profile.records["eth.ens.delegate"]) {
    otherRecords.push({
      label: "eth.ens.delegate",
      value: profile.records["eth.ens.delegate"],
    });
  }

  const expiryDate = profile.expiry
    ? new Date(profile.expiry * 1000).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto px-4 py-8 space-y-5"
    >
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="glass rounded-2xl overflow-hidden shadow-2xl shadow-black/20"
      >
        {/* Banner */}
        {profile.records.header && (
          <div className="w-full h-44 relative">
            <img
              src={resolveIpfsUrl(profile.records.header)}
              alt="Banner"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/60 to-transparent" />
          </div>
        )}

        <div
          className={`flex flex-col items-center px-6 pb-6 ${profile.records.header ? "-mt-16 relative z-10" : "pt-6"}`}
        >
          {/* Avatar */}
          <div className="w-32 h-32 rounded-full overflow-hidden ring-4 ring-white/10 shadow-2xl shadow-black/40 bg-surface-overlay">
            {profile.avatar && !avatarFailed ? (
              <img
                src={profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary to-[#a855f7] flex items-center justify-center text-white text-4xl font-bold">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="mt-5 text-center space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {profile.records.display || profile.name}
            </h1>
            {profile.records.display && (
              <p className="text-text-muted font-mono text-sm">
                {profile.name}
              </p>
            )}
            {profile.records.description && (
              <p className="text-text-secondary max-w-md mx-auto leading-relaxed">
                {profile.records.description}
              </p>
            )}
            {profile.records.url && (
              <a
                href={profile.records.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-accent text-sm hover:underline mt-1"
              >
                <Globe size={13} />
                {profile.records.url}
              </a>
            )}
          </div>
        </div>
      </motion.div>

      {/* Accounts */}
      {(activeSocials.length > 0 || profile.records.email) && (
        <Section title="Accounts" delay={0.15}>
          <div className="flex flex-wrap gap-2">
            {activeSocials.map(({ key, prefix }) => {
              const value = profile.records[key]!;
              const display = value.replace(/^@/, "");
              const href = prefix ? `${prefix}${display}` : undefined;
              const Icon = SocialIcons[key] || Globe;
              return (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass glass-hover
                             text-sm text-text-secondary hover:text-white transition-all group"
                >
                  <Icon size={15} className="text-text-muted group-hover:text-accent transition-colors" />
                  <span>@{display}</span>
                  {href && <ExternalLink size={11} className="text-text-muted" />}
                </a>
              );
            })}
            {profile.records.email && (
              <a
                href={`mailto:${profile.records.email}`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass glass-hover
                           text-sm text-text-secondary hover:text-white transition-all group"
              >
                <Mail size={15} className="text-text-muted group-hover:text-accent transition-colors" />
                <span>{profile.records.email}</span>
              </a>
            )}
          </div>
        </Section>
      )}

      {/* Addresses */}
      {profile.address && (
        <Section title="Addresses" delay={0.2}>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <span className="text-[10px] font-bold text-white">Eth</span>
              </div>
              <span className="font-mono text-text-primary">
                {truncateAddress(profile.address)}
              </span>
            </div>
            <button
              onClick={() => copyToClipboard(profile.address!)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass glass-hover
                         text-xs text-text-muted hover:text-white transition-all cursor-pointer"
            >
              {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </Section>
      )}

      {/* Other Records */}
      {(otherRecords.length > 0 ||
        profile.records.location ||
        profile.records.keywords ||
        profile.records.notice ||
        profile.records.phone) && (
        <Section title="Other Records" delay={0.25}>
          <div className="space-y-1">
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
                      className="inline-flex items-center gap-1 text-accent hover:underline text-xs break-all"
                    >
                      {value.length > 50 ? `${value.slice(0, 47)}...` : value}
                      <ExternalLink size={10} />
                    </a>
                  ) : (
                    <span className="font-mono text-xs text-text-muted break-all">
                      {value.length > 60 ? `${value.slice(0, 57)}...` : value}
                    </span>
                  )}
                </RecordRow>
              );
            })}
            {profile.records.location && (
              <RecordRow label="location" icon={MapPin}>
                <span className="text-text-secondary text-xs">
                  {profile.records.location}
                </span>
              </RecordRow>
            )}
            {profile.records.phone && (
              <RecordRow label="phone" icon={Phone}>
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
            {!profile.contentHash &&
              otherRecords.every((r) => r.label !== "contenthash") && (
                <p className="text-text-muted text-xs px-3 py-1">
                  No Content Hash
                </p>
              )}
          </div>
        </Section>
      )}

      {/* Ownership */}
      {(profile.owner || profile.registrant || profile.expiry) && (
        <Section title="Ownership" delay={0.3}>
          <div className="flex flex-wrap gap-2">
            {profile.registrant && (
              <OwnershipPill
                icon={User}
                label="owner"
                value={truncateAddress(profile.registrant)}
              />
            )}
            {profile.owner && (
              <OwnershipPill
                icon={Shield}
                label="manager"
                value={truncateAddress(profile.owner)}
              />
            )}
            {expiryDate && (
              <OwnershipPill icon={Calendar} label="expiry" value={expiryDate} />
            )}
            {profile.parent && (
              <OwnershipPill icon={Hash} label="parent" value={profile.parent} />
            )}
          </div>
          {profile.resolverAddress && (
            <p className="text-text-muted text-xs mt-3 font-mono px-1">
              Resolver: {truncateAddress(profile.resolverAddress)}
            </p>
          )}
        </Section>
      )}
    </motion.div>
  );
}

function Section({
  title,
  children,
  delay = 0,
}: {
  title: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className="glass rounded-2xl p-5 shadow-xl shadow-black/10"
    >
      <h3 className="text-accent text-xs font-semibold uppercase tracking-wider mb-3">
        {title}
      </h3>
      {children}
    </motion.div>
  );
}

function RecordRow({
  label,
  children,
  icon: Icon,
}: {
  label: string;
  children: React.ReactNode;
  icon?: typeof Globe;
}) {
  return (
    <div className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.03] transition-colors">
      {Icon && (
        <Icon size={13} className="text-text-muted mt-0.5 shrink-0" />
      )}
      <span className="text-text-muted text-xs font-mono w-28 shrink-0 pt-0.5">
        {label}
      </span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function OwnershipPill({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm">
      <Icon size={13} className="text-text-muted" />
      <span className="text-text-muted text-xs">{label}</span>
      <span className="font-medium text-text-primary">{value}</span>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-2xl mx-auto px-4 py-8 space-y-5 animate-pulse"
    >
      <div className="glass rounded-2xl p-6 shadow-2xl shadow-black/10">
        <div className="flex flex-col items-center">
          <div className="w-32 h-32 rounded-full bg-surface-overlay ring-4 ring-white/10" />
          <div className="mt-5 h-8 w-48 rounded-lg bg-surface-overlay" />
          <div className="mt-2 h-4 w-64 rounded bg-surface-overlay" />
          <div className="mt-3 h-4 w-40 rounded bg-surface-overlay" />
        </div>
      </div>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="glass rounded-2xl p-5 shadow-xl shadow-black/10">
          <div className="h-3 w-20 rounded bg-surface-overlay mb-3" />
          <div className="h-8 rounded-lg bg-surface-overlay" />
        </div>
      ))}
    </motion.div>
  );
}
