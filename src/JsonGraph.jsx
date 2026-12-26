import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
} from "@xyflow/react";
import {
  findMatchingGraphNodeIds,
  getExpandableArrayIds,
  getHiddenGraphMatchCount,
  getVisibleJsonGraph,
} from "./jsonGraph.js";

const nodeTypes = {
  object: JsonGraphNode,
  array: JsonGraphNode,
  value: JsonGraphNode,
};

function ExpandAllIcon() {
  return (
    <svg
      className="json-graph-toolbar-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 6.25 8 2.75l3.5 3.5" />
      <path d="M4.5 9.75 8 13.25l3.5-3.5" />
    </svg>
  );
}

function CollapseAllIcon() {
  return (
    <svg
      className="json-graph-toolbar-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 2.75 8 6.25l3.5-3.5" />
      <path d="M4.5 13.25 8 9.75l3.5 3.5" />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg
      className="json-graph-toolbar-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 6V2.5H6" />
      <path d="M10 2.5h3.5V6" />
      <path d="M13.5 10v3.5H10" />
      <path d="M6 13.5H2.5V10" />
    </svg>
  );
}

function ExitFullscreenIcon() {
  return (
    <svg
      className="json-graph-toolbar-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2.5V6H2.5" />
      <path d="M10 2.5V6h3.5" />
      <path d="M10 13.5V10h3.5" />
      <path d="M6 13.5V10H2.5" />
    </svg>
  );
}

function HighlightedText({ text, query }) {
  if (!query) return text;

  const term = query.toLowerCase();
  const haystack = text.toLowerCase();
  const parts = [];
  let cursor = 0;
  let matchIndex = haystack.indexOf(term, cursor);

  if (matchIndex === -1) return text;

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push(text.slice(cursor, matchIndex));
    }
    const end = matchIndex + term.length;
    parts.push(
      <mark className="graph-match" key={matchIndex}>
        {text.slice(matchIndex, end)}
      </mark>,
    );
    cursor = end;
    matchIndex = haystack.indexOf(term, cursor);
  }

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return parts;
}

function JsonGraphNode({ data }) {
  function renderProperties() {
    return (
      <div
        className="json-graph-properties nowheel nodrag nopan"
        onMouseDownCapture={(event) => event.stopPropagation()}
        onPointerDownCapture={(event) => event.stopPropagation()}
      >
        {data.properties.map((property) => (
          <div className="json-graph-property" key={property.name}>
            <span className="json-graph-property-name" title={property.name}>
              <HighlightedText text={property.name} query={data.searchQuery} />
            </span>
            <code className={`json-graph-value json-graph-value-${property.type}`}>
              <HighlightedText text={property.value} query={data.searchQuery} />
            </code>
          </div>
        ))}
      </div>
    );
  }

  const nodeClassName = [
    "json-graph-node",
    `json-graph-${data.kind}`,
    data.isMatch ? "is-match" : "",
    data.isDimmed ? "is-dimmed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={nodeClassName}>
      {!data.isRoot && (
        <Handle type="target" position={Position.Top} aria-label="Parent connection" />
      )}
      <Handle type="source" position={Position.Bottom} aria-label="Child connection" />
      <div className="json-graph-node-heading">
        <strong title={data.pathLabel}>
          <HighlightedText text={data.label} query={data.searchQuery} />
        </strong>
        <div className="json-graph-node-heading-meta">
          {data.kind === "array" && data.nullCount > 0 && (
            <span
              className="json-graph-null-badge"
              title={`Contains ${data.nullCount} null ${
                data.nullCount === 1 ? "item" : "items"
              }`}
            >
              {data.nullCount} null
            </span>
          )}
          <span className="json-graph-node-kind">{data.kind}</span>
        </div>
      </div>
      <code className="json-graph-path" title={data.pathLabel}>
        {data.pathLabel}
      </code>
      {data.kind === "array" ? (
        data.itemCount === 0 ? (
          <p className="json-graph-empty">No items</p>
        ) : (
          <>
            <button
              className="json-graph-array-toggle nodrag nopan"
              type="button"
              aria-expanded={data.isExpanded}
              aria-label={
                data.isExpanded
                  ? "Collapse array items"
                  : `Expand ${data.itemCount} array items`
              }
              onClick={data.onToggle}
            >
              {data.isExpanded
                ? "Collapse items"
                : `Expand ${data.itemCount} ${
                    data.itemCount === 1 ? "item" : "items"
                  }`}
            </button>
            {data.isExpanded && data.properties.length > 0 && renderProperties()}
            {data.isExpanded && data.childCount > 0 && (
              <p className="json-graph-empty">Child nodes connected below</p>
            )}
          </>
        )
      ) : data.properties.length > 0 ? (
        renderProperties()
      ) : data.isEmpty ? (
        <p className="json-graph-empty">
          No properties
        </p>
      ) : (
        <p className="json-graph-empty">Child nodes connected below</p>
      )}
    </article>
  );
}

function layoutJsonGraph(value, expandedArrayIds, onToggleArray) {
  const { nodes, edges } = getVisibleJsonGraph(value, expandedArrayIds);
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: "TB",
    nodesep: 44,
    ranksep: 82,
    marginx: 28,
    marginy: 28,
  });

  for (const node of nodes) {
    graph.setNode(node.id, { width: node.width, height: node.height });
  }
  for (const edge of edges) {
    graph.setEdge(edge.source, edge.target);
  }
  dagre.layout(graph);

  return {
    nodes: nodes.map((node) => {
      const { x, y } = graph.node(node.id);
      return {
        ...node,
        position: { x: x - node.width / 2, y: y - node.height / 2 },
        style: { width: node.width, height: node.height, pointerEvents: "all" },
        data:
          node.type === "array"
            ? { ...node.data, onToggle: () => onToggleArray(node.id) }
            : node.data,
      };
    }),
    edges: edges.map((edge) => ({
      ...edge,
      markerEnd: { type: MarkerType.ArrowClosed, color: "#aaa99f" },
      labelStyle: { fill: "#696960", fontSize: 10 },
      labelBgStyle: { fill: "#f8f7f2", fillOpacity: 0.95 },
      labelBgPadding: [4, 3],
    })),
  };
}

export default function JsonGraph({ value }) {
  const [expandedArrayIds, setExpandedArrayIds] = useState(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreenButtonRef = useRef(null);
  const flowInstanceRef = useRef(null);
  const pendingFitViewRef = useRef(false);
  const trimmedSearch = searchQuery.trim();
  const isSearchActive = trimmedSearch.length > 0;
  const expandableArrayIds = useMemo(
    () => getExpandableArrayIds(value),
    [value],
  );
  const allArraysExpanded =
    expandableArrayIds.length > 0 &&
    expandableArrayIds.every((id) => expandedArrayIds.has(id));
  const toggleArray = useCallback((id) => {
    setExpandedArrayIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);
  const toggleAllArrays = useCallback(() => {
    pendingFitViewRef.current = true;
    setExpandedArrayIds(
      allArraysExpanded ? new Set() : new Set(expandableArrayIds),
    );
  }, [allArraysExpanded, expandableArrayIds]);
  useEffect(() => {
    if (!isFullscreen) return undefined;

    function exitFullscreen(event) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setIsFullscreen(false);
      fullscreenButtonRef.current?.focus();
    }

    window.addEventListener("keydown", exitFullscreen);
    return () => window.removeEventListener("keydown", exitFullscreen);
  }, [isFullscreen]);
  useEffect(() => {
    if (!isFullscreen || !flowInstanceRef.current) return undefined;
    const frame = window.requestAnimationFrame(() => {
      flowInstanceRef.current?.fitView({ padding: 0.12 });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isFullscreen]);
  const graph = useMemo(
    () => layoutJsonGraph(value, expandedArrayIds, toggleArray),
    [value, expandedArrayIds, toggleArray],
  );
  useEffect(() => {
    if (!pendingFitViewRef.current || !flowInstanceRef.current) return undefined;
    pendingFitViewRef.current = false;
    const frame = window.requestAnimationFrame(() => {
      flowInstanceRef.current?.fitView({ padding: 0.12 });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [graph]);
  const matchingNodeIds = useMemo(
    () => findMatchingGraphNodeIds(graph.nodes, trimmedSearch),
    [graph.nodes, trimmedSearch],
  );
  const hiddenMatchCount = useMemo(
    () => getHiddenGraphMatchCount(value, expandedArrayIds, trimmedSearch),
    [value, expandedArrayIds, trimmedSearch],
  );
  const displayNodes = useMemo(
    () =>
      graph.nodes.map((node) => {
        const isMatch = isSearchActive && matchingNodeIds.has(node.id);
        const isDimmed = isSearchActive && !isMatch;
        return {
          ...node,
          data: {
            ...node.data,
            searchQuery: isMatch ? trimmedSearch : "",
            isMatch,
            isDimmed,
          },
        };
      }),
    [graph.nodes, matchingNodeIds, trimmedSearch, isSearchActive],
  );
  const displayEdges = useMemo(() => {
    if (!isSearchActive) return graph.edges;

    return graph.edges.map((edge) => {
      const connectsMatches =
        matchingNodeIds.has(edge.source) && matchingNodeIds.has(edge.target);
      if (connectsMatches) return edge;

      return {
        ...edge,
        style: { stroke: "#d0cfc7", opacity: 0.45 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#d0cfc7" },
        labelStyle: { fill: "#a2a199", fontSize: 10 },
        labelBgStyle: { fill: "#f4f3ed", fillOpacity: 0.7 },
      };
    });
  }, [graph.edges, matchingNodeIds, isSearchActive]);

  return (
    <section
      className={`json-graph-panel${isFullscreen ? " is-fullscreen" : ""}`}
      aria-label={isFullscreen ? "Fullscreen JSON object graph" : "JSON object graph"}
    >
      <div className="json-graph-toolbar">
        <span>
          {graph.nodes.length} {graph.nodes.length === 1 ? "node" : "nodes"}
        </span>
        <div className="json-graph-toolbar-actions">
          <span>Drag to pan · scroll to zoom</span>
          <button
            className="json-graph-toolbar-button"
            type="button"
            disabled={expandableArrayIds.length === 0}
            aria-pressed={allArraysExpanded}
            aria-label={allArraysExpanded ? "Collapse all arrays" : "Expand all arrays"}
            title={allArraysExpanded ? "Collapse all arrays" : "Expand all arrays"}
            onClick={toggleAllArrays}
          >
            {allArraysExpanded ? <CollapseAllIcon /> : <ExpandAllIcon />}
          </button>
          <button
            ref={fullscreenButtonRef}
            className="json-graph-fullscreen-button"
            type="button"
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? "Exit full screen graph" : "Show graph full screen"}
            title={isFullscreen ? "Exit full screen" : "Full screen"}
            onClick={() => setIsFullscreen((current) => !current)}
          >
            {isFullscreen ? <ExitFullscreenIcon /> : <FullscreenIcon />}
          </button>
        </div>
      </div>
      <div className="json-graph-search" role="search" aria-label="Search JSON graph">
        <label className="visually-hidden" htmlFor="graph-search-input">
          Search graph nodes
        </label>
        <input
          id="graph-search-input"
          className="tree-search-input"
          type="text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && searchQuery) {
              event.preventDefault();
              setSearchQuery("");
            }
          }}
          placeholder="Search node keys and values"
          autoComplete="off"
        />
        {searchQuery && (
          <button
            className="search-button"
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear graph search"
            title="Clear search"
          >
            Clear
          </button>
        )}
        {isSearchActive && (
          <span className="search-count" role="status" aria-live="polite">
            {matchingNodeIds.size}{" "}
            {matchingNodeIds.size === 1 ? "match" : "matches"}
            {hiddenMatchCount > 0 ? ` · ${hiddenMatchCount} in collapsed` : ""}
          </span>
        )}
      </div>
      <div className="json-graph-canvas">
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: 24 }}
          minZoom={0.2}
          maxZoom={2}
          aria-label="JSON object graph"
          onInit={(instance) => {
            flowInstanceRef.current = instance;
          }}
        >
          <Background color="#d8d7ce" gap={18} size={1} />
          <Controls position="bottom-right" showInteractive={false} />
        </ReactFlow>
      </div>
    </section>
  );
}
