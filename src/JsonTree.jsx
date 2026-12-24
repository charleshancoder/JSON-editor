import React, { useState } from "react";

function JsonValue({ value }) {
  if (typeof value === "string") {
    return <span className="value value-string">{JSON.stringify(value)}</span>;
  }

  if (value === null) {
    return <span className="value value-null">null</span>;
  }

  return <span className="value value-literal">{String(value)}</span>;
}

function TreeNode({ name, value, depth = 0 }) {
  const [isOpen, setIsOpen] = useState(depth === 0);
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object";

  if (!isObject) {
    return (
      <div className="tree-row tree-leaf" style={{ "--depth": depth }}>
        {name !== null && <span className="tree-key">{name}</span>}
        {name !== null && <span className="tree-colon">:</span>}
        <JsonValue value={value} />
      </div>
    );
  }

  const entries = Object.entries(value);
  const openToken = isArray ? "[" : "{";
  const closeToken = isArray ? "]" : "}";
  const collectionName = isArray ? "items" : "keys";

  if (entries.length === 0) {
    return (
      <div className="tree-row tree-leaf" style={{ "--depth": depth }}>
        {name !== null && <span className="tree-key">{name}</span>}
        {name !== null && <span className="tree-colon">:</span>}
        <span className="tree-bracket">
          {openToken}
          {closeToken}
        </span>
        <span className="tree-count">empty</span>
      </div>
    );
  }

  return (
    <details
      className="tree-group"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="tree-row tree-summary" style={{ "--depth": depth }}>
        {name !== null && <span className="tree-key">{name}</span>}
        {name !== null && <span className="tree-colon">:</span>}
        <span className="tree-bracket">{openToken}</span>
        <span className="tree-count">
          {entries.length} {collectionName}
        </span>
        <span className="tree-bracket">{closeToken}</span>
      </summary>
      <div className="tree-children">
        {entries.map(([key, child], index) => (
          <TreeNode
            key={`${depth}-${key}-${index}`}
            name={isArray ? `[${key}]` : key}
            value={child}
            depth={depth + 1}
          />
        ))}
      </div>
      <span className="tree-end" aria-hidden="true">
        {closeToken}
      </span>
    </details>
  );
}

export default function JsonTree({ value }) {
  return (
    <div className="tree-content">
      <TreeNode name={null} value={value} />
    </div>
  );
}
