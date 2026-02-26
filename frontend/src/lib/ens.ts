import {
  createPublicClient,
  http,
  namehash,
  keccak256,
  toBytes,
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

const ZERO_ADDR = "0x0000000000000000000000000000000000000000";
const ENS_REGISTRY = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e" as const;
const BASE_REGISTRAR = "0x57f1887a8BF19b14fC0dF6Fd9B2acc9Af147eA85" as const;

const REGISTRY_ABI = [
  {
    name: "resolver",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "owner",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

const REGISTRAR_ABI = [
  {
    name: "nameExpires",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "ownerOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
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
  {
    name: "contenthash",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "bytes" }],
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
  "eth.ens.delegate",
] as const;

export type TextRecordKey = (typeof TEXT_RECORD_KEYS)[number];

export interface ENSProfile {
  name: string;
  address: Address | null;
  avatar: string | null;
  rawAvatar: string | null;
  records: Partial<Record<TextRecordKey, string>>;
  resolverAddress: Address | null;
  owner: Address | null;
  registrant: Address | null;
  expiry: number | null;
  contentHash: string | null;
  parent: string;
}

const profileCache = new Map<string, { data: ENSProfile; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

function isZero(addr: string | null | undefined): boolean {
  return !addr || addr === ZERO_ADDR;
}

async function getResolver(node: Hex): Promise<Address | null> {
  const resolver = await client.readContract({
    address: ENS_REGISTRY,
    abi: REGISTRY_ABI,
    functionName: "resolver",
    args: [node],
  });
  if (isZero(resolver)) return null;
  return resolver;
}

async function getOwner(node: Hex): Promise<Address | null> {
  try {
    const owner = await client.readContract({
      address: ENS_REGISTRY,
      abi: REGISTRY_ABI,
      functionName: "owner",
      args: [node],
    });
    if (isZero(owner)) return null;
    return owner;
  } catch {
    return null;
  }
}

async function getAddr(resolverAddr: Address, node: Hex): Promise<Address | null> {
  try {
    const addr = await client.readContract({
      address: resolverAddr,
      abi: RESOLVER_ABI,
      functionName: "addr",
      args: [node],
    });
    if (isZero(addr)) return null;
    return addr;
  } catch {
    return null;
  }
}

async function getText(resolverAddr: Address, node: Hex, key: string): Promise<string | null> {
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

async function getContentHash(resolverAddr: Address, node: Hex): Promise<string | null> {
  try {
    const hash = await client.readContract({
      address: resolverAddr,
      abi: RESOLVER_ABI,
      functionName: "contenthash",
      args: [node],
    });
    if (!hash || hash === "0x") return null;
    return hash;
  } catch {
    return null;
  }
}

async function getNameExpires(labelHash: bigint): Promise<number | null> {
  try {
    const expires = await client.readContract({
      address: BASE_REGISTRAR,
      abi: REGISTRAR_ABI,
      functionName: "nameExpires",
      args: [labelHash],
    });
    if (!expires || expires === 0n) return null;
    return Number(expires);
  } catch {
    return null;
  }
}

async function getRegistrant(labelHash: bigint): Promise<Address | null> {
  try {
    const owner = await client.readContract({
      address: BASE_REGISTRAR,
      abi: REGISTRAR_ABI,
      functionName: "ownerOf",
      args: [labelHash],
    });
    if (isZero(owner)) return null;
    return owner;
  } catch {
    return null;
  }
}

function getLabelHash(name: string): bigint | null {
  const parts = name.split(".");
  if (parts.length < 2 || parts[parts.length - 1] !== "eth") return null;
  const label = parts.slice(0, -1).join(".");
  return BigInt(keccak256(toBytes(label)));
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

export function decodeContentHash(hex: string): string | null {
  if (!hex || hex === "0x" || hex.length < 10) return null;
  const bytes = hex.slice(2);
  // IPFS: starts with e3010170 (CIDv1 dag-pb) or e5010172 (CIDv1 libp2p-key)
  if (bytes.startsWith("e3010170") || bytes.startsWith("e5010170")) return `ipfs://${hex}`;
  // IPNS: starts with e5010172
  if (bytes.startsWith("e5010172")) return `ipns://${hex}`;
  // Swarm: starts with e40101fa
  if (bytes.startsWith("e40101fa")) return `bzz://${hex}`;
  return hex;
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

  const labelHash = getLabelHash(normalizedName);
  const parent = normalizedName.includes(".") ? normalizedName.split(".").slice(1).join(".") : "";

  // Fire all reads in parallel
  const [textResults, ownerResult, contentHashResult, expiryResult, registrantResult] =
    await Promise.all([
      Promise.allSettled(
        TEXT_RECORD_KEYS.map((key) => getText(resolverAddr, node, key)),
      ),
      getOwner(node),
      getContentHash(resolverAddr, node),
      labelHash ? getNameExpires(labelHash) : Promise.resolve(null),
      labelHash ? getRegistrant(labelHash) : Promise.resolve(null),
    ]);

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
    resolverAddress: resolverAddr,
    owner: ownerResult,
    registrant: registrantResult,
    expiry: expiryResult,
    contentHash: contentHashResult,
    parent,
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
