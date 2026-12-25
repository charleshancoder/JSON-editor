import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import DatasetAnalysis from "./DatasetAnalysis.jsx";
import JsonTree from "./JsonTree.jsx";
import { formatJson, getSourceOffset, parseJson } from "./json.js";
import { discoverJsonObjects, discoverRecordArrays } from "./jsonAnalysis.js";
import { findJsonMatches } from "./jsonSearch.js";

const starterJson = `{
  "project": "Northstar",
  "active": true,
  "settings": {
    "theme": "light",
    "refreshSeconds": 30
  },
  "members": [
    { "name": "Avery", "role": "editor" },
    { "name": "Riley", "role": "viewer" }
  ]
}`;
const savedSourceKey = "json-editor.source";
const JsonGraph = lazy(() => import("./JsonGraph.jsx"));

function getInitialSource() {
  try {
    return window.localStorage.getItem(savedSourceKey) ?? starterJson;
  } catch {
    return starterJson;
  }
}

export default function App() {
  const [source, setSource] = useState(getInitialSource);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const [activeDataView, setActiveDataView] = useState("graph");
  const [selectedDatasetKey, setSelectedDatasetKey] = useState("");
  const [selectedObjectKey, setSelectedObjectKey] = useState("");
  const [treeExpansion, setTreeExpansion] = useState({
    type: null,
    version: 0,
  });
  const sourceInputRef = useRef(null);
  const gutterLinesRef = useRef(null);
  const fileInputRef = useRef(null);
  const parsed = useMemo(() => parseJson(source), [source]);
  const datasets = useMemo(
    () => (parsed.error ? [] : discoverRecordArrays(parsed.value)),
    [parsed],
  );
  const objects = useMemo(
    () => (parsed.error ? [] : discoverJsonObjects(parsed.value)),
    [parsed],
  );
  const selectedDataset =
    datasets.find((dataset) => dataset.pathKey === selectedDatasetKey) ??
    datasets[0] ??
    null;
  const selectedObject =
    objects.find((object) => object.pathKey === selectedObjectKey) ??
    objects[0] ??
    null;
  const searchMatches = useMemo(
    () => (parsed.error ? [] : findJsonMatches(parsed.value, searchQuery)),
    [parsed, searchQuery],
  );
  const currentMatchIndex =
    searchMatches.length > 0 ? activeMatchIndex % searchMatches.length : 0;
  const lineCount = source.split("\n").length;

  useEffect(() => {
    try {
      if (source === "") {
        window.localStorage.removeItem(savedSourceKey);
      } else {
        window.localStorage.setItem(savedSourceKey, source);
      }
    } catch {
      // Storage may be unavailable in private or restricted browser contexts.
    }
  }, [source]);

  function applyFormatting(indentation) {
    if (parsed.error) return;
    setSource(formatJson(source, indentation));
  }

  async function copySource() {
    try {
      await navigator.clipboard.writeText(source);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Copy unavailable");
    }
  }

  function downloadSource() {
    const blob = new Blob([source], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "document.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function importSource(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setSource(typeof reader.result === "string" ? reader.result : "");
      setSearchQuery("");
      setActiveMatchIndex(0);
      setCopyStatus("");
      event.target.value = "";
    };
    reader.readAsText(file);
  }

  function resetSource() {
    setSource(starterJson);
    setSearchQuery("");
    setActiveMatchIndex(0);
    setCopyStatus("");
  }

  function clearSource() {
    setSource("");
    setSearchQuery("");
    setActiveMatchIndex(0);
    setCopyStatus("");
  }

  function focusParseError() {
    if (!parsed.error) return;
    const offset =
      parsed.error.offset ??
      getSourceOffset(source, parsed.error.line, parsed.error.column);
    sourceInputRef.current?.focus();
    sourceInputRef.current?.setSelectionRange(offset, offset);
  }

  function syncGutterScroll(event) {
    if (gutterLinesRef.current) {
      gutterLinesRef.current.style.transform = `translateY(-${event.currentTarget.scrollTop}px)`;
    }
  }

  function requestTreeExpansion(type) {
    if (type === "collapse") {
      setSearchQuery("");
      setActiveMatchIndex(0);
    }
    setTreeExpansion((current) => ({
      type,
      version: current.version + 1,
    }));
  }

  return (
    <main className="app-shell">
      <header className="masthead">
        <div className="wordmark">
          <span className="wordmark-mark" aria-hidden="true">
            {"{}"}
          </span>
          <span>JSON Editor</span>
        </div>
        <span className="masthead-note">
          <span className="local-only-mark" aria-hidden="true" />
          100% client-side
        </span>
      </header>

      <section className="workspace" aria-labelledby="page-title">
        <div className="workspace-heading">
          <div>
            <p className="heading-index">BROWSER JSON WORKSPACE</p>
            <h1 id="page-title">See your JSON as a graph.</h1>
            <p className="heading-description">
              Follow nested objects and arrays from one connected view.
            </p>
          </div>
          <div className="workspace-status">
            <div className="privacy-badge" title="JSON is processed and stored only in this browser">
              <span className="privacy-icon" aria-hidden="true">◆</span>
              <span>
                <strong>Local only</strong>
                <small>No server uploads</small>
              </span>
            </div>
            <div
              className={`parse-status ${parsed.error ? "status-error" : "status-valid"}`}
              role="status"
              aria-live="polite"
            >
              <span className="status-mark" aria-hidden="true" />
              {parsed.error
                ? `Error · ${parsed.error.line}:${parsed.error.column}`
                : "Valid JSON"}
            </div>
          </div>
        </div>

        <div className="editor-layout">
          <section className="editor-column" aria-label="JSON source">
            <div className="view-heading" aria-hidden="true">
              <span className="view-number">01</span>
              <span>Source</span>
              <span className="view-detail">EDITABLE</span>
            </div>
            <div className="editor-toolbar">
              <span className="toolbar-label">JSON SOURCE</span>
              <div className="format-actions" aria-label="Formatting actions">
                <input
                  ref={fileInputRef}
                  className="visually-hidden"
                  type="file"
                  accept=".json,application/json,text/json"
                  onChange={importSource}
                />
                <button
                  className="format-button"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Open
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={() => applyFormatting(2)}
                  disabled={Boolean(parsed.error)}
                >
                  Beautify
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={() => applyFormatting(0)}
                  disabled={Boolean(parsed.error)}
                >
                  Minify
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={copySource}
                  aria-label="Copy JSON source"
                >
                  Copy
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={downloadSource}
                >
                  Save
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={resetSource}
                >
                  Reset
                </button>
                <button
                  className="format-button"
                  type="button"
                  onClick={clearSource}
                  disabled={source.length === 0}
                >
                  Clear
                </button>
              </div>
            </div>
            <label className="visually-hidden" htmlFor="json-source">
              JSON source editor
            </label>
            <div className="source-editor">
              <div className="source-gutter" aria-hidden="true">
                <div ref={gutterLinesRef} className="source-gutter-lines">
                  {Array.from({ length: lineCount }, (_, index) => {
                    const lineNumber = index + 1;
                    const isErrorLine = parsed.error?.line === lineNumber;

                    return (
                      <div
                        key={lineNumber}
                        className={`source-gutter-line${isErrorLine ? " source-gutter-error" : ""}`}
                      >
                        <span className="gutter-marker">{isErrorLine ? "!" : ""}</span>
                        <span>{lineNumber}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <textarea
                ref={sourceInputRef}
                id="json-source"
                className="source-input"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                onScroll={syncGutterScroll}
                spellCheck="false"
                autoCapitalize="off"
                autoCorrect="off"
                wrap="off"
                aria-invalid={Boolean(parsed.error)}
                aria-describedby={parsed.error ? "parse-error" : "source-help"}
              />
            </div>
            {parsed.error ? (
              <div id="parse-error" className="editor-message error-message" role="alert">
                {parsed.error.line ? (
                  <button
                    className="error-location"
                    type="button"
                    onClick={focusParseError}
                    aria-label={`Jump to error at line ${parsed.error.line}, column ${parsed.error.column}`}
                  >
                    Line {parsed.error.line}, column {parsed.error.column}
                  </button>
                ) : null}
                {parsed.error.locationIsFallback ? (
                  <span>Approximate location. </span>
                ) : null}
                <span>{parsed.error.message}</span>
              </div>
            ) : (
              <p id="source-help" className="editor-message">
                Your text stays in this browser.
                {copyStatus ? ` ${copyStatus}.` : ""}
              </p>
            )}
          </section>

          <div className="center-rail" aria-hidden="true">
            <span className="rail-marker" />
          </div>

          <section className="tree-column" aria-label="JSON inspection views">
            <div className="view-heading tree-heading" aria-hidden="true">
              <span className="view-number">02</span>
              <span>Inspect</span>
              <span className="view-detail">GRAPH · TREE · ANALYSIS</span>
            </div>
            <div className="analysis-tabs" role="group" aria-label="Inspect data">
              <button
                id="graph-tab"
                className="analysis-tab"
                type="button"
                aria-pressed={activeDataView === "graph"}
                onClick={() => setActiveDataView("graph")}
              >
                Graph
              </button>
              <button
                id="tree-tab"
                className="analysis-tab"
                type="button"
                aria-pressed={activeDataView === "tree"}
                onClick={() => setActiveDataView("tree")}
              >
                Tree
              </button>
              <button
                id="analysis-tab"
                className="analysis-tab"
                type="button"
                aria-pressed={activeDataView === "analysis"}
                onClick={() => setActiveDataView("analysis")}
              >
                Analyze
                {objects.length > 0 && (
                  <span className="analysis-tab-count" title="JSON objects">
                    {objects.length}
                  </span>
                )}
              </button>
            </div>
            <div
              id="inspect-panel"
              className="inspect-panel"
            >
              {activeDataView === "tree" ? (
                <>
                  <div className="tree-toolbar">
                    <span className="toolbar-label">STRUCTURE</span>
                    <div className="tree-toolbar-actions">
                      {!parsed.error && (
                        <span className="tree-summary">
                          {Array.isArray(parsed.value)
                            ? `${parsed.value.length} root items`
                            : parsed.value !== null && typeof parsed.value === "object"
                              ? `${Object.keys(parsed.value).length} root keys`
                              : "1 root value"}
                        </span>
                      )}
                      {!parsed.error && (
                        <>
                          <button
                            className="search-button"
                            type="button"
                            onClick={() => requestTreeExpansion("expand")}
                          >
                            Expand
                          </button>
                          <button
                            className="search-button"
                            type="button"
                            onClick={() => requestTreeExpansion("collapse")}
                          >
                            Collapse
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {!parsed.error && (
                    <div className="tree-search" role="search" aria-label="Search JSON tree">
                      <label className="visually-hidden" htmlFor="tree-search-input">
                        Search JSON keys and string values
                      </label>
                      <input
                        id="tree-search-input"
                        className="tree-search-input"
                        type="text"
                        value={searchQuery}
                        onChange={(event) => {
                          setSearchQuery(event.target.value);
                          setActiveMatchIndex(0);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && searchMatches.length > 0) {
                            event.preventDefault();
                            setActiveMatchIndex((current) =>
                              (current + (event.shiftKey ? -1 : 1) + searchMatches.length) %
                              searchMatches.length,
                            );
                          }
                        }}
                        placeholder="Search keys and string values"
                        autoComplete="off"
                      />
                      {searchQuery && (
                        <button
                          className="search-button"
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setActiveMatchIndex(0);
                          }}
                          aria-label="Clear search"
                          title="Clear search"
                        >
                          Clear
                        </button>
                      )}
                      {searchQuery && (
                        <span className="search-count" role="status" aria-live="polite">
                          {searchMatches.length > 0
                            ? `${currentMatchIndex + 1} / ${searchMatches.length}`
                            : "0 matches"}
                        </span>
                      )}
                    </div>
                  )}
                  {parsed.error ? (
                    <div className="tree-empty">
                      <span className="empty-mark" aria-hidden="true">
                        !
                      </span>
                      <p>Tree view is paused.</p>
                      <span>Fix the source to see its structure.</span>
                    </div>
                  ) : (
                    <JsonTree
                      value={parsed.value}
                      searchQuery={searchQuery}
                      matches={searchMatches}
                      activeMatchIndex={currentMatchIndex}
                      expansionRequest={treeExpansion}
                    />
                  )}
                </>
              ) : activeDataView === "analysis" && parsed.error ? (
                <div className="analysis-empty-state">
                  <span className="empty-mark" aria-hidden="true">!</span>
                  <h2>Analysis paused</h2>
                  <p>Fix the JSON source to analyze its data.</p>
                </div>
              ) : activeDataView === "analysis" && (selectedDataset || selectedObject) ? (
                <DatasetAnalysis
                  datasets={datasets}
                  selectedDataset={selectedDataset}
                  onSelectDataset={setSelectedDatasetKey}
                  objects={objects}
                  selectedObject={selectedObject}
                  onSelectObject={setSelectedObjectKey}
                />
              ) : activeDataView === "analysis" ? (
                <div className="analysis-empty-state">
                  <span className="analysis-empty-mark" aria-hidden="true">∑</span>
                  <h2>No objects found</h2>
                  <p>
                    This JSON contains no objects to inspect or record arrays to profile.
                  </p>
                </div>
              ) : parsed.error ? (
                <div className="tree-empty">
                  <span className="empty-mark" aria-hidden="true">!</span>
                  <p>Graph view is paused.</p>
                  <span>Fix the source to see its structure.</span>
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="tree-empty" role="status">
                      <p>Loading graph visualization…</p>
                    </div>
                  }
                >
                  <JsonGraph value={parsed.value} />
                </Suspense>
              )}
            </div>
          </section>
        </div>

        <footer className="workspace-footer">
          <span>{lineCount} {lineCount === 1 ? "line" : "lines"}</span>
          <span className="footer-divider" aria-hidden="true">
            /
          </span>
          <span>Edits stay local</span>
          <span className="footer-attribution">Browser-based JSON</span>
        </footer>
      </section>
    </main>
  );
}
