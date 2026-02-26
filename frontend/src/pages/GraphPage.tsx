import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import ForceGraph from "force-graph";
import { resolveENSProfile, isValidENSName, type ENSProfile } from "../lib/ens";
import { fetchEdges, createEdge, deleteEdge, type Edge } from "../lib/api";

interface GNode {
  id: string;
  profile?: ENSProfile | null;
  avatarImg?: HTMLImageElement | null;
  _color: string;
  x?: number;
  y?: number;
}

interface GLink {
  source: string;
  target: string;
  dbEdge?: Edge;
}

const DEFAULT_PAIRS = `vitalik.eth, balajis.eth
vitalik.eth, nick.eth
balajis.eth, nick.eth`;

const PALETTE = [
  "#5b5bd6", "#70b8ff", "#e5484d", "#30a46c",
  "#f5a623", "#8b5cf6", "#ec4899", "#14b8a6",
];

const NODE_R = 18;

export function GraphPage() {
  const [input, setInput] = useState(DEFAULT_PAIRS);
  const [hasGraph, setHasGraph] = useState(false);
  const [addEdgeMode, setAddEdgeMode] = useState(false);
  const [selectedNodeForEdge, setSelectedNodeForEdge] = useState<string | null>(null);
  const [dbEdges, setDbEdges] = useState<Edge[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const graphContainerRef = useRef<HTMLDivElement>(null);
  const graphInstanceRef = useRef<unknown>(null);
  const navigate = useNavigate();

  // Refs for add-edge state accessible in callbacks
  const addEdgeModeRef = useRef(addEdgeMode);
  const selectedNodeRef = useRef(selectedNodeForEdge);
  addEdgeModeRef.current = addEdgeMode;
  selectedNodeRef.current = selectedNodeForEdge;

  useEffect(() => {
    fetchEdges().then(setDbEdges);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function parsePairs(text: string): Array<[string, string]> {
    const pairs: Array<[string, string]> = [];
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split(",").map((s) => s.trim().toLowerCase());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        if (isValidENSName(parts[0]) && isValidENSName(parts[1])) {
          pairs.push([parts[0], parts[1]]);
        }
      }
    }
    return pairs;
  }

  function handleVisualize(e: FormEvent) {
    e.preventDefault();
    const pairs = parsePairs(input);
    if (pairs.length === 0) {
      showToast("No valid ENS pairs found. Use format: name1.eth, name2.eth");
      return;
    }

    const nodeIds = new Set<string>();
    const links: GLink[] = [];
    const seen = new Set<string>();

    const pairKey = (a: string, b: string) => a < b ? `${a}\0${b}` : `${b}\0${a}`;

    // DB edges take priority (they carry metadata for deletion)
    for (const edge of dbEdges) {
      nodeIds.add(edge.ens_name_1);
      nodeIds.add(edge.ens_name_2);
      const key = pairKey(edge.ens_name_1, edge.ens_name_2);
      seen.add(key);
      links.push({ source: edge.ens_name_1, target: edge.ens_name_2, dbEdge: edge });
    }

    for (const [a, b] of pairs) {
      nodeIds.add(a);
      nodeIds.add(b);
      const key = pairKey(a, b);
      if (!seen.has(key)) {
        seen.add(key);
        links.push({ source: a, target: b });
      }
    }

    const nodes: GNode[] = Array.from(nodeIds).map((id, i) => ({
      id,
      _color: PALETTE[i % PALETTE.length],
    }));

    renderGraph(nodes, links);
    setHasGraph(true);
  }

  function renderGraph(nodes: GNode[], links: GLink[]) {
    const el = graphContainerRef.current;
    if (!el) return;

    // Destroy previous
    const prev = graphInstanceRef.current as { _destructor?: () => void } | null;
    if (prev?._destructor) prev._destructor();
    el.innerHTML = "";

    const fg = ForceGraph()(el);
    graphInstanceRef.current = fg;

    fg
      .backgroundColor("#111113")
      .width(el.clientWidth)
      .height(el.clientHeight)
      .nodeCanvasObject((node: GNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const x = node.x ?? 0;
        const y = node.y ?? 0;

        if (node.avatarImg?.complete && node.avatarImg.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, NODE_R, 0, 2 * Math.PI);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(node.avatarImg, x - NODE_R, y - NODE_R, NODE_R * 2, NODE_R * 2);
          ctx.restore();
          ctx.beginPath();
          ctx.arc(x, y, NODE_R, 0, 2 * Math.PI);
          ctx.strokeStyle = "rgba(255,255,255,0.2)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          const grad = ctx.createRadialGradient(x - NODE_R * 0.3, y - NODE_R * 0.3, NODE_R * 0.1, x, y, NODE_R);
          grad.addColorStop(0, node._color);
          grad.addColorStop(1, darken(node._color));
          ctx.beginPath();
          ctx.arc(x, y, NODE_R, 0, 2 * Math.PI);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.1)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.font = `bold ${NODE_R * 0.85}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(node.id.charAt(0).toUpperCase(), x, y + 1);
        }

        const fontSize = Math.max(3, 13 / globalScale);
        ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#ccc";
        ctx.fillText(node.id, x, y + NODE_R + 3);
      })
      .nodePointerAreaPaint((node: GNode, color: string, ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.arc(node.x ?? 0, node.y ?? 0, NODE_R + 4, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
      })
      .linkColor((link: GLink) => link.dbEdge ? "#30a46c" : "rgba(255,255,255,0.15)")
      .linkWidth((link: GLink) => link.dbEdge ? 2.5 : 1.2)
      .linkDirectionalParticles(1)
      .linkDirectionalParticleWidth(2)
      .linkDirectionalParticleColor(() => "#70b8ff")
      .onNodeClick((node: GNode) => {
        if (addEdgeModeRef.current) {
          if (!selectedNodeRef.current) {
            setSelectedNodeForEdge(node.id);
            showToast(`Selected ${node.id}. Click another node to create edge.`);
          } else if (selectedNodeRef.current !== node.id) {
            const from = selectedNodeRef.current;
            const to = node.id;
            setSelectedNodeForEdge(null);
            setAddEdgeMode(false);
            createEdge(from, to).then((edge) => {
              if (edge) {
                setDbEdges((prev) => [...prev, edge]);
                showToast(`Edge created: ${from} ↔ ${to}`);
              } else {
                showToast("Failed to create edge. Backend not running?");
              }
            });
          }
        } else {
          navigate(`/profile/${node.id}`);
        }
      })
      .onLinkClick((link: GLink) => {
        if (link.dbEdge) {
          const src = typeof link.source === "object" ? (link.source as GNode).id : link.source;
          const tgt = typeof link.target === "object" ? (link.target as GNode).id : link.target;
          if (confirm(`Delete edge between ${src} and ${tgt}?`)) {
            deleteEdge(link.dbEdge.id).then((ok) => {
              if (ok) {
                setDbEdges((prev) => prev.filter((e) => e.id !== link.dbEdge!.id));
                showToast("Edge deleted");
              }
            });
          }
        }
      })
      .cooldownTicks(80)
      .d3AlphaDecay(0.03)
      .d3VelocityDecay(0.3)
      .warmupTicks(30)
      .graphData({ nodes, links });

    setTimeout(() => fg.zoomToFit(500, 80), 800);

    // Resolve profiles async
    resolveProfiles(nodes, fg);
  }

  async function resolveProfiles(nodes: GNode[], fg: ReturnType<typeof ForceGraph>) {
    const results = await Promise.allSettled(
      nodes.map((n) => resolveENSProfile(n.id)),
    );
    nodes.forEach((node, i) => {
      const result = results[i];
      if (result?.status === "fulfilled" && result.value) {
        node.profile = result.value;
        if (result.value.avatar) {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = result.value.avatar;
          img.onload = () => {
            node.avatarImg = img;
            const data = fg.graphData();
            fg.graphData(data);
          };
        }
      }
    });
  }

  // Handle window resize
  useEffect(() => {
    function handleResize() {
      const fg = graphInstanceRef.current as { width?: (n: number) => void; height?: (n: number) => void } | null;
      if (fg?.width && fg?.height && graphContainerRef.current) {
        fg.width(graphContainerRef.current.clientWidth);
        fg.height(graphContainerRef.current.clientHeight);
      }
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const fg = graphInstanceRef.current as { _destructor?: () => void } | null;
      fg?._destructor?.();
    };
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      <div className="border-b border-glass-border bg-white/[0.03] backdrop-blur-xl px-4 py-4">
        <form onSubmit={handleVisualize} className="max-w-4xl mx-auto flex gap-4 items-start">
          <div className="flex-1">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={"Enter ENS name pairs (one per line, comma-separated)\ne.g. vitalik.eth, balajis.eth"}
              rows={3}
              className="w-full px-4 py-3 rounded-xl glass
                         text-text-primary placeholder-text-muted text-sm font-mono
                         focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/40
                         resize-none transition-all"
            />
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover
                         text-white font-medium text-sm transition-colors cursor-pointer"
            >
              Visualize
            </button>
            {hasGraph && (
              <button
                type="button"
                onClick={() => { setAddEdgeMode(!addEdgeMode); setSelectedNodeForEdge(null); }}
                className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  addEdgeMode
                    ? "bg-success/20 border-success text-success"
                    : "glass glass-hover text-text-secondary hover:text-text-primary"
                }`}
              >
                {addEdgeMode ? "Adding Edge..." : "+ Add Edge"}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="flex-1 relative overflow-hidden">
        {/* Force-graph renders into this div outside React's control */}
        <div ref={graphContainerRef} className="absolute inset-0" />

        {!hasGraph && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-text-muted z-10 pointer-events-none">
            <div className="text-6xl opacity-20">🕸</div>
            <p className="text-lg">Enter ENS name pairs above and click Visualize</p>
            <p className="text-sm text-text-muted">
              Nodes are clickable &mdash; click to view their ENS profile
            </p>
          </div>
        )}

        {addEdgeMode && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg bg-success/20 border border-success text-success text-sm pointer-events-none">
            {selectedNodeForEdge
              ? `Selected: ${selectedNodeForEdge}. Click another node to connect.`
              : "Click a node to start creating an edge."}
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl glass text-text-primary text-sm shadow-xl shadow-black/30 z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

function darken(hex: string): string {
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - 50);
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - 50);
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - 50);
  return `rgb(${r},${g},${b})`;
}
