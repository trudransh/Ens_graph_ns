/// <reference types="@rsbuild/core/types" />

interface ImportMetaEnv {
  readonly PUBLIC_ALCHEMY_API_KEY?: string;
  readonly PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "force-graph" {
  interface ForceGraphInstance {
    graphData(data?: { nodes: unknown[]; links: unknown[] }): ForceGraphInstance;
    backgroundColor(color: string): ForceGraphInstance;
    nodeCanvasObject(fn?: unknown): ForceGraphInstance;
    nodePointerAreaPaint(fn?: unknown): ForceGraphInstance;
    linkColor(fn: unknown): ForceGraphInstance;
    linkWidth(fn: unknown): ForceGraphInstance;
    linkDirectionalParticles(n: number): ForceGraphInstance;
    linkDirectionalParticleWidth(n: number): ForceGraphInstance;
    linkDirectionalParticleColor(fn: unknown): ForceGraphInstance;
    onNodeClick(fn: unknown): ForceGraphInstance;
    onNodeHover(fn: unknown): ForceGraphInstance;
    onLinkClick(fn: unknown): ForceGraphInstance;
    cooldownTicks(n: number): ForceGraphInstance;
    d3AlphaDecay(n: number): ForceGraphInstance;
    d3VelocityDecay(n: number): ForceGraphInstance;
    warmupTicks(n: number): ForceGraphInstance;
    zoomToFit(ms?: number, padding?: number): ForceGraphInstance;
    width(n?: number): ForceGraphInstance;
    height(n?: number): ForceGraphInstance;
    _destructor?(): void;
    [key: string]: unknown;
  }

  function ForceGraph(): (container: HTMLElement) => ForceGraphInstance;
  export default ForceGraph;
}

declare module "react-force-graph-2d" {
  import type { Component } from "react";

  interface NodeObject {
    id: string;
    x?: number;
    y?: number;
    vx?: number;
    vy?: number;
    fx?: number;
    fy?: number;
    [key: string]: unknown;
  }

  interface LinkObject {
    source: string | NodeObject;
    target: string | NodeObject;
    [key: string]: unknown;
  }

  interface GraphData {
    nodes: NodeObject[];
    links: LinkObject[];
  }

  interface ForceGraphProps {
    graphData?: GraphData;
    width?: number;
    height?: number;
    backgroundColor?: string;
    nodeLabel?: string | ((node: NodeObject) => string);
    nodeColor?: string | ((node: NodeObject) => string);
    nodeVal?: number | ((node: NodeObject) => number);
    nodeRelSize?: number;
    nodeCanvasObject?: (
      node: NodeObject,
      ctx: CanvasRenderingContext2D,
      globalScale: number,
    ) => void;
    nodeCanvasObjectMode?: string | ((node: NodeObject) => string);
    linkColor?: string | ((link: LinkObject) => string);
    linkWidth?: number | ((link: LinkObject) => number);
    linkDirectionalParticles?: number;
    linkDirectionalParticleWidth?: number;
    onNodeClick?: (node: NodeObject, event: MouseEvent) => void;
    onNodeHover?: (node: NodeObject | null, prev: NodeObject | null) => void;
    onLinkClick?: (link: LinkObject, event: MouseEvent) => void;
    cooldownTicks?: number;
    warmupTicks?: number;
    d3AlphaDecay?: number;
    d3VelocityDecay?: number;
    ref?: React.Ref<ForceGraphMethods>;
    [key: string]: unknown;
  }

  interface ForceGraphMethods {
    d3Force: (forceName: string, force?: unknown) => unknown;
    d3ReheatSimulation: () => void;
    zoomToFit: (ms?: number, padding?: number) => void;
    centerAt: (x?: number, y?: number, ms?: number) => void;
    zoom: (k?: number, ms?: number) => void;
  }

  const ForceGraph2D: React.FC<ForceGraphProps>;
  export default ForceGraph2D;
  export type { NodeObject, LinkObject, GraphData, ForceGraphProps, ForceGraphMethods };
}
