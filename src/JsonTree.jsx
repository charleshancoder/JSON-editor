import React, { useEffect, useMemo, useState } from "react";
import { getJsonSearchPathKey } from "./jsonSearch.js";

function HighlightedText({
  text,
  query,
  matchIndex,
  activeMatchIndex,
  range,
}) {
  if (matchIndex === undefined) return text;

  const start = range?.start ?? text.toLowerCase().indexOf(query.toLowerCase());
  if (start < 0) return text;
  const end = range?.end ?? start + query.length;
  const isCurrent = matchIndex === activeMatchIndex;
  return (
    <>
      {text.slice(0, start)}
      <mark
        className={`tree-match${isCurrent ? " tree-match-current" : ""}`}
        id={`json-search-match-${matchIndex}`}
      >
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

function JsonValue({ value, query, matchIndex, activeMatchIndex }) {
  if (typeof value === "string") {
    const serialized = JSON.stringify(value).slice(1, -1);
    const matchStart =
      matchIndex === undefined
        ? -1
        : value.toLowerCase().indexOf(query.toLowerCase());
    let range;
    if (matchStart >= 0) {
      const encodedPrefix = JSON.stringify(value.slice(0, matchStart)).slice(
        1,
        -1,
      );
      const encodedMatch = JSON.stringify(
        value.slice(matchStart, matchStart + query.length),
      ).slice(1, -1);
      range = {
        start: encodedPrefix.length,
        end: encodedPrefix.length + encodedMatch.length,
      };
    }

    return (
      <span className="value value-string">
        {'"'}
        <HighlightedText
          text={serialized}
          query={query}
          matchIndex={matchIndex}
          activeMatchIndex={activeMatchIndex}
          range={range}
        />
        {'"'}
      </span>
    );
  }

  if (value === null) {
    return <span className="value value-null">null</span>;
  }

  return <span className="value value-literal">{String(value)}</span>;
}

function TreeNode({
  name,
  value,
  depth = 0,
  path,
  matchIndexes,
  openPaths,
  activeMatchIndex,
  searchQuery,
  expansionRequest,
}) {
  const [isOpen, setIsOpen] = useState(depth === 0);
  useEffect(() => {
    if (!expansionRequest.type) return;
    setIsOpen(expansionRequest.type === "expand");
  }, [expansionRequest]);
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object";
  const pathKey = getJsonSearchPathKey(path);
  const keyMatchIndex = matchIndexes.get(`${pathKey}:key`);
  const valueMatchIndex = matchIndexes.get(`${pathKey}:value`);

  function renderName() {
    if (name === null) return null;
    return (
      <>
        <HighlightedText
          text={name}
          query={searchQuery}
          matchIndex={keyMatchIndex}
          activeMatchIndex={activeMatchIndex}
        />
        <span className="tree-colon">:</span>
      </>
    );
  }

  if (!isObject) {
    return (
      <div className="tree-row tree-leaf" style={{ "--depth": depth }}>
        {name !== null && <span className="tree-key">{renderName()}</span>}
        <JsonValue
          value={value}
          query={searchQuery}
          matchIndex={valueMatchIndex}
          activeMatchIndex={activeMatchIndex}
        />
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
        {name !== null && <span className="tree-key">{renderName()}</span>}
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
      open={isOpen || openPaths.has(pathKey)}
      onToggle={(event) => {
        if (openPaths.has(pathKey)) {
          if (!event.currentTarget.open) event.currentTarget.open = true;
          return;
        }
        setIsOpen(event.currentTarget.open);
      }}
    >
      <summary className="tree-row tree-summary" style={{ "--depth": depth }}>
        {name !== null && <span className="tree-key">{renderName()}</span>}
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
            path={isArray ? [...path, index] : [...path, key]}
            matchIndexes={matchIndexes}
            openPaths={openPaths}
            activeMatchIndex={activeMatchIndex}
            searchQuery={searchQuery}
            expansionRequest={expansionRequest}
          />
        ))}
      </div>
      <span className="tree-end" aria-hidden="true">
        {closeToken}
      </span>
    </details>
  );
}

export default function JsonTree({
  value,
  searchQuery,
  matches,
  activeMatchIndex,
  expansionRequest = { type: null, version: 0 },
}) {
  const matchIndexes = useMemo(
    () =>
      new Map(
        matches.map((match, index) => [
          `${getJsonSearchPathKey(match.path)}:${match.field}`,
          index,
        ]),
      ),
    [matches],
  );
  const openPaths = useMemo(() => {
    const paths = new Set();
    for (const match of matches) {
      for (let length = 0; length <= match.path.length; length += 1) {
        paths.add(getJsonSearchPathKey(match.path.slice(0, length)));
      }
    }
    return paths;
  }, [matches]);

  useEffect(() => {
    if (!searchQuery || matches.length === 0) return;
    document
      .getElementById(`json-search-match-${activeMatchIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeMatchIndex, matches, searchQuery]);

  return (
    <div className="tree-content">
      <TreeNode
        name={null}
        value={value}
        path={[]}
        matchIndexes={matchIndexes}
        openPaths={openPaths}
        activeMatchIndex={activeMatchIndex}
        searchQuery={searchQuery}
        expansionRequest={expansionRequest}
      />
    </div>
  );
}
