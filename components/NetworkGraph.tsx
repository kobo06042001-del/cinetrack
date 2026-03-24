"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as d3 from "d3";

import { fetchWithRetry } from "@/lib/fetchWithTimeout";
import type { NetworkEdge, NetworkNode } from "@/types/movie";

interface NetworkGraphProps {
  personId: number;
}

type GraphNode = d3.SimulationNodeDatum &
  NetworkNode & {
    fx?: number | null;
    fy?: number | null;
    radius: number;
  };

type GraphLink = d3.SimulationLinkDatum<GraphNode> &
  NetworkEdge & {
    source: string | GraphNode;
    target: string | GraphNode;
  };

function getNodeCoordX(nodeRef: string | GraphNode): number {
  if (typeof nodeRef === "object" && nodeRef !== null) {
    return nodeRef.x ?? 0;
  }
  return 0;
}

function getNodeCoordY(nodeRef: string | GraphNode): number {
  if (typeof nodeRef === "object" && nodeRef !== null) {
    return nodeRef.y ?? 0;
  }
  return 0;
}

interface NetworkResponse {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  centerPerson: { id: number; name: string };
}

function parseNumericId(nodeId: string): number {
  const [, rawId] = nodeId.split("-");
  return Number.parseInt(rawId ?? "", 10);
}

function nodeRadius(node: NetworkNode, centerPersonId: number): number {
  const base = Math.max(9, Math.min(26, 10 + node.popularity / 8));
  if (node.id === `person-${centerPersonId}`) {
    return base + 8;
  }
  return base;
}

export default function NetworkGraph({ personId }: NetworkGraphProps) {
  const router = useRouter();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [data, setData] = useState<NetworkResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [majorOnly, setMajorOnly] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/network/${personId}`, {}, { retries: 1, timeoutMs: 15000 });
        if (!res.ok) {
          throw new Error("관계망 데이터를 불러오지 못했습니다.");
        }
        const json = (await res.json()) as NetworkResponse;
        if (!mounted) {
          return;
        }
        setData(json);
        setMajorOnly((json.nodes.length ?? 0) > 50);
      } catch (fetchError) {
        if (!mounted) {
          return;
        }
        setData(null);
        setError(fetchError instanceof Error ? fetchError.message : "관계망 데이터를 불러오지 못했습니다.");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [personId]);

  const filteredData = useMemo(() => {
    if (!data) {
      return null;
    }
    if (!majorOnly) {
      return data;
    }
    const keepNodeIds = new Set<string>();
    keepNodeIds.add(`person-${personId}`);
    for (const edge of data.edges) {
      if (edge.type === "collaborated" && edge.weight < 2) {
        continue;
      }
      keepNodeIds.add(edge.source);
      keepNodeIds.add(edge.target);
    }
    return {
      ...data,
      nodes: data.nodes.filter((node) => keepNodeIds.has(node.id)),
      edges: data.edges.filter((edge) => keepNodeIds.has(edge.source) && keepNodeIds.has(edge.target)),
    };
  }, [data, majorOnly, personId]);

  useEffect(() => {
    if (!filteredData || !svgRef.current) {
      return;
    }

    const width = 980;
    const height = 560;
    const nodes: GraphNode[] = filteredData.nodes.map((node) => ({
      ...node,
      radius: nodeRadius(node, personId),
    }));
    const links: GraphLink[] = filteredData.edges.map((edge) => ({ ...edge }));

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const container = svg.append("g");
    const defs = svg.append("defs");

    for (const node of nodes) {
      if (!node.imageUrl) {
        continue;
      }
      const patternId = `node-image-${node.id}`;
      const pattern = defs
        .append("pattern")
        .attr("id", patternId)
        .attr("patternUnits", "objectBoundingBox")
        .attr("width", 1)
        .attr("height", 1);
      pattern
        .append("image")
        .attr("href", node.imageUrl)
        .attr("width", node.radius * 2)
        .attr("height", node.radius * 2)
        .attr("preserveAspectRatio", "xMidYMid slice");
    }

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 2.6])
      .on("zoom", (event) => {
        container.attr("transform", event.transform.toString());
      });
    svg.call(zoom);

    const linkLayer = container
      .append("g")
      .attr("stroke", "rgba(225, 191, 84, 0.42)")
      .attr("stroke-opacity", 0.8);
    const linkSelection = linkLayer
      .selectAll("line")
      .data(links)
      .enter()
      .append("line")
      .attr("stroke-width", (edge) => Math.max(1, Math.min(4, edge.weight)));

    const nodeLayer = container.append("g");
    const nodeSelection = nodeLayer
      .selectAll<SVGGElement, GraphNode>("g")
      .data(nodes)
      .enter()
      .append("g")
      .style("cursor", "pointer");

    nodeSelection
      .append("circle")
      .attr("r", (node) => node.radius + (node.isTrending ? 4 : 0))
      .attr("fill", "none")
      .attr("stroke", (node) => (node.isTrending ? "#e1bf54" : "transparent"))
      .attr("stroke-width", (node) => (node.isTrending ? 2 : 0))
      .attr("class", (node) => (node.isTrending ? "animate-pulse" : ""));

    nodeSelection
      .append("circle")
      .attr("r", (node) => node.radius)
      .attr("fill", (node) => (node.imageUrl ? `url(#node-image-${node.id})` : "rgba(24, 35, 54, 0.96)"))
      .attr("stroke", (node) => {
        if (node.type === "movie") {
          return "#e1bf54";
        }
        if (node.id === `person-${personId}`) {
          return "#f8fbff";
        }
        return "#7fb2ff";
      })
      .attr("stroke-width", (node) => (node.id === `person-${personId}` ? 3 : 2));

    nodeSelection
      .append("title")
      .text((node) => node.label);

    nodeSelection
      .append("text")
      .attr("y", (node) => node.radius + 13)
      .attr("text-anchor", "middle")
      .attr("font-size", 10)
      .attr("fill", "#d7e0ef")
      .text((node) => (node.label.length > 12 ? `${node.label.slice(0, 12)}…` : node.label));

    nodeSelection.on("click", (_, node) => {
      const numericId = parseNumericId(node.id);
      if (!Number.isFinite(numericId)) {
        return;
      }
      if (node.type === "movie") {
        router.push(`/movie/${numericId}`);
        return;
      }
      router.push(`/actor/${numericId}`);
    });

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        "link",
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id((node) => node.id)
          .distance((edge) => (edge.type === "collaborated" ? 120 : 90)),
      )
      .force("charge", d3.forceManyBody().strength(-240))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide<GraphNode>().radius((node) => node.radius + 12));

    const drag = d3
      .drag<SVGGElement, GraphNode>()
      .on("start", (event, node) => {
        if (!event.active) {
          simulation.alphaTarget(0.3).restart();
        }
        node.fx = node.x ?? 0;
        node.fy = node.y ?? 0;
      })
      .on("drag", (event, node) => {
        node.fx = event.x;
        node.fy = event.y;
      })
      .on("end", (event, node) => {
        if (!event.active) {
          simulation.alphaTarget(0);
        }
        node.fx = null;
        node.fy = null;
      });
    nodeSelection.call(drag);

    simulation.on("tick", () => {
      linkSelection
        .attr("x1", (edge) => getNodeCoordX(edge.source))
        .attr("y1", (edge) => getNodeCoordY(edge.source))
        .attr("x2", (edge) => getNodeCoordX(edge.target))
        .attr("y2", (edge) => getNodeCoordY(edge.target));

      nodeSelection.attr("transform", (node) => `translate(${node.x ?? 0},${node.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [filteredData, personId, router]);

  if (loading) {
    return (
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <h2 className="mb-3 text-lg font-semibold">함께한 사람들</h2>
        <div className="h-[560px] animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <h2 className="mb-3 text-lg font-semibold">함께한 사람들</h2>
        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">함께한 사람들</h2>
        <button
          type="button"
          className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-secondary)]"
          onClick={() => setMajorOnly((prev) => !prev)}
        >
          {majorOnly ? "주요 협업자만 보기 ON" : "전체 보기"}
        </button>
      </div>
      <svg ref={svgRef} className="h-[560px] w-full rounded-lg border border-[var(--border)] bg-[var(--bg)]" />
    </section>
  );
}
