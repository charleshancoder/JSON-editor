import React, { useMemo, useState } from "react";
import JsonTree from "./JsonTree.jsx";
import { formatJson, parseJson } from "./json.js";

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

export default function App() {
  const [source, setSource] = useState(starterJson);
  const parsed = useMemo(() => parseJson(source), [source]);
  const lineCount = source.split("\n").length;

  function applyFormatting(indentation) {
    if (parsed.error) return;
    setSource(formatJson(source, indentation));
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
        <span className="masthead-note">A clear view of your data</span>
      </header>

      <section className="workspace" aria-labelledby="page-title">
        <div className="workspace-heading">
          <div>
            <p className="heading-index">BROWSER JSON WORKSPACE</p>
            <h1 id="page-title">Read it two ways.</h1>
            <p className="heading-description">
              Edit the source. Follow the shape.
            </p>
          </div>
          <div
            className={`parse-status ${parsed.error ? "status-error" : "status-valid"}`}
            role="status"
            aria-live="polite"
          >
            <span className="status-mark" aria-hidden="true" />
            {parsed.error ? "Needs attention" : "Valid JSON"}
          </div>
        </div>

        <div className="view-headings" aria-hidden="true">
          <div className="view-heading">
            <span className="view-number">01</span>
            <span>Source</span>
            <span className="view-detail">EDITABLE</span>
          </div>
          <div className="view-heading tree-heading">
            <span className="view-number">02</span>
            <span>Tree</span>
            <span className="view-detail">READ ONLY</span>
          </div>
        </div>

        <div className="editor-layout">
          <section className="editor-column" aria-label="JSON source">
            <div className="editor-toolbar">
              <span className="toolbar-label">JSON SOURCE</span>
              <div className="format-actions" aria-label="Formatting actions">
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
              </div>
            </div>
            <label className="visually-hidden" htmlFor="json-source">
              JSON source editor
            </label>
            <textarea
              id="json-source"
              className="source-input"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              spellCheck="false"
              autoCapitalize="off"
              autoCorrect="off"
              aria-invalid={Boolean(parsed.error)}
              aria-describedby={parsed.error ? "parse-error" : "source-help"}
            />
            {parsed.error ? (
              <p id="parse-error" className="editor-message error-message" role="alert">
                {parsed.error.line
                  ? `Line ${parsed.error.line}, column ${parsed.error.column}: `
                  : ""}
                {parsed.error.message}
              </p>
            ) : (
              <p id="source-help" className="editor-message">
                Your text stays in this browser.
              </p>
            )}
          </section>

          <div className="center-rail" aria-hidden="true">
            <span className="rail-marker" />
          </div>

          <section className="tree-column" aria-label="JSON tree view">
            <div className="tree-toolbar">
              <span className="toolbar-label">STRUCTURE</span>
              {!parsed.error && (
                <span className="tree-summary">
                  {Array.isArray(parsed.value)
                    ? `${parsed.value.length} root items`
                    : parsed.value !== null && typeof parsed.value === "object"
                      ? `${Object.keys(parsed.value).length} root keys`
                      : "1 root value"}
                </span>
              )}
            </div>
            {parsed.error ? (
              <div className="tree-empty">
                <span className="empty-mark" aria-hidden="true">
                  !
                </span>
                <p>Tree view is paused.</p>
                <span>Fix the source to see its structure.</span>
              </div>
            ) : (
              <JsonTree value={parsed.value} />
            )}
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
