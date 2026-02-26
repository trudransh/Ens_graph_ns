import {
  useState,
  useCallback,
  useRef,
  useEffect,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import ForceGraph2D from "react-force-graph-2d";
import type {
  NodeObject,
  LinkObject,
  GraphData,
  ForceGraphMethods,
} from "react-force-graph-2d";
import { resolveENSProfile, isValidENSName, type ENSProfile } from "../lib/ens";
import { fetchEdges, createEdge, deleteEdge, type Edge } from "../lib/api";

interface GraphNode extends NodeObject {
  id: string;
  profile?: ENSProfile | null;
  avatarImg?: HTMLImageElement | null;
  loading?: boolean;
  color?: string;
}

interface GraphLink extends LinkObject {
  source: string | GraphNode;
  target: string | GraphNode;
  dbEdge?: Edge;
}

const DEFAULT_PAIRS = `vitalik.eth, balajis.eth
vitalik.eth, nick.eth
balajis.eth, nick.eth`;

const NODE_R = 8;

const PALETTE = [
  "#5b5bd6",
  "#70b8ff",
  "#e5484d",
  "#30a46c",
  "#f5a623",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
];

export function GraphPage() {
  const [input, setInput] = useState(DEFAULT_PAIRS);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [addEdgeMode, setAddEdgeMode] = useState(false);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [dbEdges, setDbEdges] = useState<Edge[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<ForceGraphMethods>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    function updateSize() {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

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

  function buildGraph(
    pairs: Array<[string, string]>,
    dbEdgeList: Edge[],
  ): GraphData {
    const nodeIds = new Set<string>();
    const links: GraphLink[] = [];

    for (const [a, b] of pairs) {
      nodeIds.add(a);
      nodeIds.add(b);
      links.push({ source: a, target: b });
    }

    for (const edge of dbEdgeList) {
      nodeIds.add(edge.ens_name_1);
      nodeIds.add(edge.ens_name_2);
      const exists = links.some(
        (l) =>
          (sid(l) === edge.ens_name_1 && tid(l) === edge.ens_name_2) ||
          (sid(l) === edge.ens_name_2 && tid(l) === edge.ens_name_1),
      );
      if (!exists) {
        links.push({
          source: edge.ens_name_1,
          target: edge.ens_name_2,
          dbEdge: edge,
        });
      }
    }

    const nodes: GraphNode[] = Array.from(nodeIds).map((id, i) => ({
      id,
      loading: true,
      color: PALETTE[i % PALETTE.length],
    }));

    return { nodes, links };
  }

  function sid(link: GraphLink): string {
    return typeof link.source === "string" ? link.source : link.source.id;
  }
  function tid(link: GraphLink): string {
    return typeof link.target === "string" ? link.target : link.target.id;
  }

  async function resolveNodeProfiles(nodes: GraphNode[]) {
    const results = await Promise.allSettled(
      nodes.map((n) => resolveENSProfile(n.id)),
    );
    setGraphData((prev) => {
      if (!prev) return prev;
      const updated = prev.nodes.map((node, i) => {
        const gn = node as GraphNode;
        const result = results[i];
        if (result?.status === "fulfilled" && result.value) {
          const profile = result.value;
          let avatarImg: HTMLImageElement | null = null;
          if (profile.avatar) {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = profile.avatar;
            img.onload = () => setGraphData((g) => (g ? { ...g } : g));
            avatarImg = img;
          }
          return { ...gn, profile, avatarImg, loading: false };
        }
        return { ...gn, loading: false };
      });
      return { nodes: updated, links: prev.links };
    });
  }

  function handleVisualize(e: FormEvent) {
    e.preventDefault();
    const pairs = parsePairs(input);
    if (pairs.length === 0) {
      showToast("No valid ENS pairs found. Use format: name1.eth, name2.eth");
      return;
    }
    const data = buildGraph(pairs, dbEdges);
    setGraphData(data);
    resolveNodeProfiles(data.nodes as GraphNode[]);
    setTimeout(() => fgRef.current?.zoomToFit(400, 80), 800);
  }

  const handleNodeClick = useCallback(
    (node: NodeObject) => {
      const gn = node as GraphNode;
      if (addEdgeMode) {
        if (!selectedNode) {
          setSelectedNode(gn.id);
          showToast(`Selected ${gn.id}. Click another node to create edge.`);
        } else if (selectedNode !== gn.id) {
          const from = selectedNode;
          const to = gn.id;
          setSelectedNode(null);
          setAddEdgeMode(false);
          createEdge(from, to).then((edge) => {
            if (edge) {
              setDbEdges((prev) => [...prev, edge]);
              setGraphData((prev) => {
                if (!prev) return prev;
                return {
                  nodes: prev.nodes,
                  links: [
                    ...prev.links,
                    { source: from, target: to, dbEdge: edge } as GraphLink,
                  ],
                };
              });
              showToast(`Edge created: ${from} <-> ${to}`);
            } else {
              showToast("Failed to create edge. Is the backend running?");
            }
          });
        }
      } else {
        navigate(`/profile/${gn.id}`);
      }
    },
    [addEdgeMode, selectedNode, navigate],
  );

  const handleLinkClick = useCallback((link: LinkObject) => {
    const gl = link as GraphLink;
    if (gl.dbEdge) {
      if (confirm(`Delete edge between ${sid(gl)} and ${tid(gl)}?`)) {
        deleteEdge(gl.dbEdge.id).then((ok) => {
          if (ok) {
            setDbEdges((prev) => prev.filter((e) => e.id !== gl.dbEdge!.id));
            setGraphData((prev) => {
              if (!prev) return prev;
              return {
                nodes: prev.nodes,
                links: prev.links.filter((l) => l !== link),
              };
            });
            showToast("Edge deleted");
          } else {
            showToast("Failed to delete edge");
          }
        });
      }
    }
  }, []);

  const paintNode = useCallback(
    (node: NodeObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const gn = node as GraphNode;
      const x = gn.x ?? 0;
      const y = gn.y ?? 0;
      const r = Math.sqrt(3) * NODE_R; // match nodeVal=3
      const isHovered = hoveredNode === gn.id;
      const isSelected = selectedNode === gn.id;

      if (
        gn.avatarImg &&
        gn.avatarImg.complete &&
        gn.avatarImg.naturalWidth > 0
      ) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.clip();
        ctx.drawImage(gn.avatarImg, x - r, y - r, r * 2, r * 2);
        ctx.restore();
      }

      if (isHovered || isSelected) {
        ctx.beginPath();
        ctx.arc(x, y, r + 2, 0, 2 * Math.PI);
        ctx.strokeStyle = isSelected ? "#30a46c" : "#70b8ff";
        ctx.lineWidth = 2 / globalScale;
        ctx.stroke();
      }

      const fontSize = 12 / globalScale;
      if (fontSize > 1) {
        ctx.font = `${fontSize}px Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#ededef";
        ctx.fillText(gn.id, x, y + r + 2);
      }
    },
    [hoveredNode, selectedNode],
  );

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      <div className="border-b border-border bg-surface-raised px-4 py-4">
        <form
          onSubmit={handleVisualize}
          className="max-w-4xl mx-auto flex gap-4 items-start"
        >
          <div className="flex-1">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={"Enter ENS name pairs (one per line, comma-separated)\ne.g. vitalik.eth, balajis.eth"}
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border
                         text-text-primary placeholder-text-muted text-sm font-mono
                         focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary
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
            {graphData && (
              <button
                type="button"
                onClick={() => {
                  setAddEdgeMode(!addEdgeMode);
                  setSelectedNode(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  addEdgeMode
                    ? "bg-success/20 border-success text-success"
                    : "bg-surface-overlay border-border text-text-secondary hover:text-text-primary"
                }`}
              >
                {addEdgeMode ? "Adding Edge..." : "+ Add Edge"}
              </button>
            )}
          </div>
        </form>
      </div>

      <div ref={containerRef} className="flex-1 relative overflow-hidden">
        {graphData ? (
          <ForceGraph2D
            ref={fgRef as React.MutableRefObject<ForceGraphMethods>}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            backgroundColor="#111113"
            nodeRelSize={6}
            nodeVal={10}
            nodeLabel={(node: NodeObject) => (node as GraphNode).id}
            nodeAutoColorBy="id"
            nodeCanvasObjectMode="after"
            nodeCanvasObject={paintNode}
            minZoom={0.5}
            maxZoom={10}
            linkColor={(link: LinkObject) =>
              (link as GraphLink).dbEdge ? "#30a46c" : "#555"
            }
            linkWidth={(link: LinkObject) =>
              (link as GraphLink).dbEdge ? 2.5 : 1.5
            }
            linkDirectionalParticles={1}
            linkDirectionalParticleWidth={2}
            onNodeClick={handleNodeClick}
            onNodeHover={(node: NodeObject | null) =>
              setHoveredNode(node ? (node as GraphNode).id : null)
            }
            onLinkClick={handleLinkClick}
            cooldownTicks={100}
            d3AlphaDecay={0.02}
            d3VelocityDecay={0.3}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted">
            <div className="text-6xl opacity-20">🕸</div>
            <p className="text-lg">
              Enter ENS name pairs above and click Visualize
            </p>
            <p className="text-sm text-text-muted">
              Nodes are clickable &mdash; click to view their ENS profile
            </p>
          </div>
        )}

        {addEdgeMode && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-success/20 border border-success text-success text-sm">
            {selectedNode
              ? `Selected: ${selectedNode}. Click another node to connect.`
              : "Click a node to start creating an edge."}
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl bg-surface-overlay border border-border text-text-primary text-sm shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
