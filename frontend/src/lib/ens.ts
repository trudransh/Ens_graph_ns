import {
  createPublicClient,
  http,
  namehash,
  type Address,
  type Hex,
} from "viem";
import { mainnet } from "viem/chains";
import { normalize } from "viem/ens";

const ALCHEMY_KEY =
  (typeof import.meta.env !== "undefined"
    ? import.meta.env.PUBLIC_ALCHEMY_API_KEY
    : "") ?? "";
const RPC_URL = ALCHEMY_KEY
  ? `https://eth-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}`
  : "https://ethereum-rpc.publicnode.com";

export const client = createPublicClient({
  chain: mainnet,
  transport: http(RPC_URL),
});

const ENS_REGISTRY = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e" as const;

const REGISTRY_ABI = [
  {
    name: "resolver",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

const RESOLVER_ABI = [
  {
    name: "addr",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "text",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
  },
] as const;

const TEXT_RECORD_KEYS = [
  "avatar",
  "description",
  "display",
  "email",
  "url",
  "location",
  "com.twitter",
  "com.github",
  "com.discord",
  "org.telegram",
  "com.reddit",
  "com.linkedin",
  "io.keybase",
  "header",
  "keywords",
  "notice",
  "phone",
  "com.instagram",
  "com.youtube",
] as const;

export type TextRecordKey = (typeof TEXT_RECORD_KEYS)[number];

export interface ENSProfile {
  name: string;
  address: Address | null;
  avatar: string | null;
  rawAvatar: string | null;
  records: Partial<Record<TextRecordKey, string>>;
}

const profileCache = new Map<string, { data: ENSProfile; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

async function getResolver(node: Hex): Promise<Address | null> {
  const resolver = await client.readContract({
    address: ENS_REGISTRY,
    abi: REGISTRY_ABI,
    functionName: "resolver",
    args: [node],
  });
  if (!resolver || resolver === "0x0000000000000000000000000000000000000000")
    return null;
  return resolver;
}

async function getAddr(
  resolverAddr: Address,
  node: Hex,
): Promise<Address | null> {
  try {
    const addr = await client.readContract({
      address: resolverAddr,
      abi: RESOLVER_ABI,
      functionName: "addr",
      args: [node],
    });
    if (!addr || addr === "0x0000000000000000000000000000000000000000")
      return null;
    return addr;
  } catch {
    return null;
  }
}

async function getText(
  resolverAddr: Address,
  node: Hex,
  key: string,
): Promise<string | null> {
  try {
    const val = await client.readContract({
      address: resolverAddr,
      abi: RESOLVER_ABI,
      functionName: "text",
      args: [node, key],
    });
    return val || null;
  } catch {
    return null;
  }
}

const IPFS_GATEWAY = "https://cloudflare-ipfs.com/ipfs/";

export function resolveIpfsUrl(url: string): string {
  if (url.startsWith("ipfs://")) return `${IPFS_GATEWAY}${url.slice(7)}`;
  if (url.startsWith("Qm")) return `${IPFS_GATEWAY}${url}`;
  return url;
}

function resolveAvatarUrl(raw: string, ensName: string): string | null {
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("ipfs://")) return `${IPFS_GATEWAY}${raw.slice(7)}`;
  if (raw.startsWith("Qm")) return `${IPFS_GATEWAY}${raw}`;
  if (raw.startsWith("data:")) return raw;
  if (raw.startsWith("eip155:")) {
    return `https://metadata.ens.domains/mainnet/avatar/${ensName}`;
  }
  return `https://metadata.ens.domains/mainnet/avatar/${ensName}`;
}

export async function resolveENSProfile(
  ensName: string,
): Promise<ENSProfile | null> {
  const normalizedName = normalize(ensName);
  const node = namehash(normalizedName);

  const cached = profileCache.get(normalizedName);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const resolverAddr = await getResolver(node);
  if (!resolverAddr) return null;

  const address = await getAddr(resolverAddr, node);
  if (!address) return null;

  const textResults = await Promise.allSettled(
    TEXT_RECORD_KEYS.map((key) => getText(resolverAddr, node, key)),
  );

  const records: Partial<Record<TextRecordKey, string>> = {};
  TEXT_RECORD_KEYS.forEach((key, i) => {
    const result = textResults[i];
    if (result?.status === "fulfilled" && result.value) {
      records[key] = result.value;
    }
  });

  const rawAvatar = records.avatar || null;
  const avatar = rawAvatar ? resolveAvatarUrl(rawAvatar, normalizedName) : null;

  const profile: ENSProfile = {
    name: normalizedName,
    address,
    avatar,
    rawAvatar,
    records,
  };

  profileCache.set(normalizedName, { data: profile, timestamp: Date.now() });
  return profile;
}

export function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function isValidENSName(name: string): boolean {
  try {
    normalize(name);
    return name.includes(".");
  } catch {
    return false;
  }
}
