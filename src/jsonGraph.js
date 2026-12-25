import { describeJsonPath } from "./jsonAnalysis.js";

const nodeWidth = 286;
const nodeBaseHeight = 84;
const propertyRowHeight = 48;
const propertyListMaxHeight = 200;
const arrayToggleHeight = 24;

function isCollection(value) {
  return Array.isArray(value) || (value !== null && typeof value === "object");
}

function getValueType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value === "object" ? "object" : typeof value;
}

function createValueEntry(name, value) {
  return {
    name,
    type: getValueType(value),
    value: JSON.stringify(value),
  };
}

export function createJsonGraph(value) {
  const nodes = [];
  const edges = [];

  function visit(current, path, label, parentId, edgeLabel) {
    const id = `json:${JSON.stringify(path)}`;
    const kind = Array.isArray(current)
      ? "array"
      : current !== null && typeof current === "object"
        ? "object"
        : "value";
    const properties = [];
    const children = [];

    if (kind === "object") {
      for (const [key, child] of Object.entries(current)) {
        if (isCollection(child)) {
          children.push({ child, path: [...path, key], label: key });
        } else {
          properties.push(createValueEntry(key, child));
        }
      }
    } else if (kind === "array") {
      current.forEach((child, index) => {
        const itemLabel = `[${index}]`;
        if (isCollection(child)) {
          children.push({ child, path: [...path, index], label: itemLabel });
        } else {
          properties.push(createValueEntry(itemLabel, child));
        }
      });
    } else {
      properties.push(createValueEntry("value", current));
    }

    const height =
      nodeBaseHeight +
      (kind === "array" && current.length > 0 ? arrayToggleHeight : 0) +
      Math.min(properties.length * propertyRowHeight, propertyListMaxHeight);
    nodes.push({
      id,
      type: kind,
      position: { x: 0, y: 0 },
      width: nodeWidth,
      height,
      data: {
        kind,
        label,
        pathLabel: describeJsonPath(path),
        properties,
        itemCount: kind === "array" ? current.length : 0,
        childCount: children.length,
        isEmpty: kind !== "value" && properties.length === 0 && children.length === 0,
        isRoot: parentId === null,
        isExpanded: false,
      },
    });

    if (parentId !== null) {
      const edgeId = `edge:${JSON.stringify([parentId, id])}`;
      edges.push({
        id: edgeId,
        source: parentId,
        target: id,
        label: edgeLabel,
        type: "smoothstep",
      });
    }

    for (const child of children) {
      visit(child.child, child.path, child.label, id, child.label);
    }
  }

  visit(value, [], "$", null, null);
  return { nodes, edges };
}

export function getVisibleJsonGraph(value, expandedArrayIds = new Set()) {
  const graph = createJsonGraph(value);
  const childrenByNode = new Map();
  const hiddenNodeIds = new Set();

  for (const edge of graph.edges) {
    const children = childrenByNode.get(edge.source) ?? [];
    children.push(edge.target);
    childrenByNode.set(edge.source, children);
  }

  function hideDescendants(parentId) {
    for (const childId of childrenByNode.get(parentId) ?? []) {
      if (hiddenNodeIds.has(childId)) continue;
      hiddenNodeIds.add(childId);
      hideDescendants(childId);
    }
  }

  for (const node of graph.nodes) {
    if (node.type === "array" && !expandedArrayIds.has(node.id)) {
      hideDescendants(node.id);
    }
  }

  const nodes = graph.nodes
    .filter((node) => !hiddenNodeIds.has(node.id))
    .map((node) => {
      if (node.type !== "array") return node;
      const isExpanded = expandedArrayIds.has(node.id);
      return {
        ...node,
        height:
          isExpanded || node.data.itemCount === 0
            ? node.height
            : nodeBaseHeight + arrayToggleHeight,
        data: { ...node.data, isExpanded },
      };
    });
  const edges = graph.edges.filter(
    (edge) =>
      !hiddenNodeIds.has(edge.source) && !hiddenNodeIds.has(edge.target),
  );

  return { nodes, edges };
}
