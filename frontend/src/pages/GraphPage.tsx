import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Plus, Trash2, Zap } from "lucide-react";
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
  "#3b82f6", "#a855f7", "#ec4899", "#30a46c",
  "#f5a623", "#70b8ff", "#e5484d", "#14b8a6",
];

const NODE_R = 20;

export function GraphPage() {
  const [input, setInput] = useState(DEFAULT_PAIRS);
  const [hasGraph, setHasGraph] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [addEdgeMode, setAddEdgeMode] = useState(false);
  const [selectedNodeForEdge, setSelectedNodeForEdge] = useState<string | null>(null);
  const [dbEdges, setDbEdges] = useState<Edge[]>([]);
  const graphContainerRef = useRef<HTMLDivElement>(null);
  const graphInstanceRef = useRef<unknown>(null);
  const navigate = useNavigate();

  const addEdgeModeRef = useRef(addEdgeMode);
  const selectedNodeRef = useRef(selectedNodeForEdge);
  addEdgeModeRef.current = addEdgeMode;
  selectedNodeRef.current = selectedNodeForEdge;

  useEffect(() => {
    fetchEdges().then(setDbEdges);
  }, []);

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
      toast.error("No valid ENS pairs found. Use format: name1.eth, name2.eth");
      return;
    }

    const nodeIds = new Set<string>();
    const links: GLink[] = [];
    const seen = new Set<string>();
    const pairKey = (a: string, b: string) => a < b ? `${a}\0${b}` : `${b}\0${a}`;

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
    toast.success(`Graph loaded with ${nodes.length} nodes`);
  }

  function renderGraph(nodes: GNode[], links: GLink[]) {
    const el = graphContainerRef.current;
    if (!el) return;

    const prev = graphInstanceRef.current as { _destructor?: () => void } | null;
    if (prev?._destructor) prev._destructor();
    el.innerHTML = "";

    const fg = ForceGraph()(el);
    graphInstanceRef.current = fg;

    fg
      .backgroundColor("transparent")
      .width(el.clientWidth)
      .height(el.clientHeight)
      .nodeCanvasObject((node: GNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const x = node.x ?? 0;
        const y = node.y ?? 0;

        // Outer glow
        ctx.save();
        ctx.shadowBlur = 16;
        ctx.shadowColor = node._color + "60";
        ctx.beginPath();
        ctx.arc(x, y, NODE_R + 2, 0, 2 * Math.PI);
        ctx.fillStyle = node._color + "15";
        ctx.fill();
        ctx.restore();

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
          ctx.strokeStyle = "rgba(255,255,255,0.15)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          const grad = ctx.createRadialGradient(
            x - NODE_R * 0.3, y - NODE_R * 0.3, NODE_R * 0.1,
            x, y, NODE_R,
          );
          grad.addColorStop(0, node._color);
          grad.addColorStop(1, darken(node._color));
          ctx.beginPath();
          ctx.arc(x, y, NODE_R, 0, 2 * Math.PI);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.font = `bold ${NODE_R * 0.85}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(node.id.charAt(0).toUpperCase(), x, y + 1);
        }

        // Pill-shaped label background
        const fontSize = Math.max(3.5, 13 / globalScale);
        ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`;
        const textWidth = ctx.measureText(node.id).width;
        const pillPad = fontSize * 0.4;
        const pillH = fontSize * 1.5;
        const pillW = textWidth + pillPad * 2;
        const pillY = y + NODE_R + 4;

        ctx.fillStyle = "rgba(0,0,0,0.55)";
        const pillR = pillH / 2;
        ctx.beginPath();
        ctx.roundRect(x - pillW / 2, pillY - pillH / 2, pillW, pillH, pillR);
        ctx.fill();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e0e0e0";
        ctx.fillText(node.id, x, pillY);
      })
      .nodePointerAreaPaint((node: GNode, color: string, ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.arc(node.x ?? 0, node.y ?? 0, NODE_R + 6, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
      })
      .linkColor((link: GLink) => link.dbEdge ? "rgba(48,164,108,0.7)" : "rgba(255,255,255,0.15)")
      .linkWidth((link: GLink) => link.dbEdge ? 3 : 1.5)
      .linkDirectionalParticles(1)
      .linkDirectionalParticleWidth(3)
      .linkDirectionalParticleColor(() => "#70b8ff")
      .onNodeClick((node: GNode) => {
        if (addEdgeModeRef.current) {
          if (!selectedNodeRef.current) {
            setSelectedNodeForEdge(node.id);
            toast.info(`Selected ${node.id}. Click another node to connect.`);
          } else if (selectedNodeRef.current !== node.id) {
            const from = selectedNodeRef.current;
            const to = node.id;
            setSelectedNodeForEdge(null);
            setAddEdgeMode(false);
            createEdge(from, to).then((edge) => {
              if (edge) {
                setDbEdges((prev) => [...prev, edge]);
                toast.success(`Edge created: ${from} ↔ ${to}`);
              } else {
                toast.error("Failed to create edge");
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
          deleteEdge(link.dbEdge.id).then((ok) => {
            if (ok) {
              setDbEdges((prev) => prev.filter((e) => e.id !== link.dbEdge!.id));
              toast.success(`Edge deleted: ${src} ↔ ${tgt}`);
            }
          });
        }
      })
      .cooldownTicks(80)
      .d3AlphaDecay(0.03)
      .d3VelocityDecay(0.3)
      .warmupTicks(30)
      .graphData({ nodes, links });

    fg.d3Force("charge")?.strength(-400);
    fg.d3Force("link")?.distance(120);

    setTimeout(() => fg.zoomToFit(500, 100), 800);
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

  useEffect(() => {
    return () => {
      const fg = graphInstanceRef.current as { _destructor?: () => void } | null;
      fg?._destructor?.();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="relative"
      style={{ height: "calc(100vh - 4rem)" }}
    >
      {/* Full-bleed graph canvas */}
      <div ref={graphContainerRef} className="absolute inset-0 z-0" />

      {/* Empty state */}
      {!hasGraph && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-text-muted z-10 pointer-events-none">
          <div className="w-20 h-20 rounded-full glass flex items-center justify-center">
            <Zap size={28} className="text-text-muted" />
          </div>
          <p className="text-lg font-medium text-text-secondary">
            Enter ENS name pairs to visualize
          </p>
          <p className="text-sm">
            Click nodes to view profiles &middot; Click green edges to delete
          </p>
        </div>
      )}

      {/* Floating glass panel */}
      <div className="absolute top-4 right-4 z-20 w-80">
        <AnimatePresence>
          {panelOpen ? (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="glass rounded-2xl shadow-2xl shadow-black/30 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
                <span className="text-sm font-medium text-text-primary">Network Builder</span>
                <button
                  onClick={() => setPanelOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/5 transition-colors text-text-muted hover:text-white cursor-pointer"
                >
                  <ChevronUp size={16} />
                </button>
              </div>

              <form onSubmit={handleVisualize} className="p-4 space-y-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={"name1.eth, name2.eth\nname3.eth, name4.eth"}
                  rows={4}
                  className="w-full px-3 py-2.5 rounded-xl glass
                             text-text-primary placeholder-text-muted text-xs font-mono
                             glow-ring resize-none transition-all"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl
                               bg-primary hover:bg-primary-hover text-white font-medium text-sm
                               transition-all hover:shadow-lg hover:shadow-primary/20 cursor-pointer"
                  >
                    <Zap size={14} />
                    Visualize
                  </button>
                  {hasGraph && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddEdgeMode(!addEdgeMode);
                        setSelectedNodeForEdge(null);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium
                                  transition-all cursor-pointer border ${
                        addEdgeMode
                          ? "bg-success/15 border-success/50 text-success"
                          : "glass glass-hover text-text-secondary hover:text-white"
                      }`}
                    >
                      <Plus size={13} />
                      {addEdgeMode ? "Adding..." : "Edge"}
                    </button>
                  )}
                </div>
              </form>

              {/* DB edges list */}
              {dbEdges.length > 0 && (
                <div className="border-t border-white/5 px-4 py-3 max-h-40 overflow-y-auto">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                    Saved Edges ({dbEdges.length})
                  </p>
                  <div className="space-y-1">
                    {dbEdges.map((edge) => (
                      <div
                        key={edge.id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors group"
                      >
                        <span className="text-xs text-text-secondary font-mono truncate">
                          {edge.ens_name_1} ↔ {edge.ens_name_2}
                        </span>
                        <button
                          onClick={() =>
                            deleteEdge(edge.id).then((ok) => {
                              if (ok) {
                                setDbEdges((prev) =>
                                  prev.filter((e) => e.id !== edge.id),
                                );
                                toast.success("Edge deleted");
                              }
                            })
                          }
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md
                                     hover:bg-error/15 text-text-muted hover:text-error
                                     transition-all cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.button
              key="collapsed"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={() => setPanelOpen(true)}
              className="glass rounded-full p-3 shadow-xl shadow-black/20 hover:bg-white/[0.07] transition-all cursor-pointer ml-auto block"
            >
              <ChevronDown size={16} className="text-text-secondary" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Add-edge mode indicator */}
      <AnimatePresence>
        {addEdgeMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl
                       glass border-success/30 text-success text-sm pointer-events-none"
          >
            {selectedNodeForEdge
              ? `Selected: ${selectedNodeForEdge}. Click another node.`
              : "Click a node to start creating an edge."}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function darken(hex: string): string {
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - 50);
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - 50);
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - 50);
  return `rgb(${r},${g},${b})`;
}
