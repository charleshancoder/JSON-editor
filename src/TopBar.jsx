import React, { useEffect, useRef, useState } from "react";
import { JSON_SAMPLES } from "./samples.js";

function CodeDrawerIcon() {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2.5" width="12" height="11" rx="1" />
      <path d="M6.25 2.5v11" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.25 10.25 3.25 3.25" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="3.25" cy="8" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="12.75" cy="8" r="1.3" />
    </svg>
  );
}

export default function TopBar({
  isDrawerOpen,
  onToggleDrawer,
  parseError,
  searchInputRef,
  searchQuery,
  onSearchChange,
  onSearchKeyDown,
  searchStatusText,
  activeView,
  onChangeView,
  objectCount,
  lineCount,
  copyStatus,
  canUndo,
  onUndo,
  onBeautify,
  onMinify,
  onCopy,
  onOpenFile,
  onDownload,
  onLoadSample,
  onNewEmpty,
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuContainerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const isSearchSupported = activeView === "graph" || activeView === "tree";

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    function handlePointerDown(event) {
      if (!menuContainerRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  function runMenuAction(action) {
    setIsMenuOpen(false);
    action();
  }

  return (
    <header className="topbar" aria-label="Workspace controls">
      <div className="topbar-left">
        <span className="topbar-mark" aria-hidden="true" title="JSON Graph · Local only">
          {"{}"}
        </span>
        <button
          className={`topbar-edit-button${isDrawerOpen ? " is-active" : ""}${parseError ? " has-error" : ""}`}
          type="button"
          aria-pressed={isDrawerOpen}
          onClick={onToggleDrawer}
          title={parseError ? `Parse error at ${parseError.line}:${parseError.column}` : "Toggle Source drawer (Ctrl+E)"}
        >
          <CodeDrawerIcon />
          <span className="topbar-edit-label">Edit JSON</span>
          {parseError && (
            <span className="topbar-error-dot" aria-label={`Error at line ${parseError.line}, column ${parseError.column}`}>
              {parseError.line}:{parseError.column}
            </span>
          )}
        </button>
      </div>

      <span className="topbar-sep" aria-hidden="true" />

      <div
        className={`topbar-search${!isSearchSupported ? " is-disabled" : ""}`}
        role="search"
        aria-label={activeView === "tree" ? "Search JSON tree" : "Search JSON graph"}
      >
        <SearchIcon />
        <label className="visually-hidden" htmlFor="topbar-search-input">
          {activeView === "tree"
            ? "Search JSON keys and string values"
            : "Search graph node keys and values"}
        </label>
        <input
          ref={searchInputRef}
          id="topbar-search-input"
          className="topbar-search-input"
          type="text"
          value={searchQuery}
          disabled={!isSearchSupported}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder={
            activeView === "analysis"
              ? "Search (Graph & Tree)"
              : activeView === "tree"
                ? "Search keys & values…"
                : "Search graph…"
          }
          autoComplete="off"
        />
        {isSearchSupported && searchQuery && (
          <>
            <span className="topbar-search-count" role="status" aria-live="polite">
              {searchStatusText}
            </span>
            <button
              className="topbar-search-clear"
              type="button"
              onClick={() => {
                onSearchChange("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              title="Clear search"
            >
              ×
            </button>
          </>
        )}
      </div>

      <span className="topbar-sep" aria-hidden="true" />

      <div className="topbar-views" role="group" aria-label="View mode">
        <button
          id="graph-tab"
          className="topbar-view-tab"
          type="button"
          aria-pressed={activeView === "graph"}
          onClick={() => onChangeView("graph")}
        >
          Graph
        </button>
        <button
          id="tree-tab"
          className="topbar-view-tab"
          type="button"
          aria-pressed={activeView === "tree"}
          onClick={() => onChangeView("tree")}
        >
          Tree
        </button>
        <button
          id="analysis-tab"
          className="topbar-view-tab"
          type="button"
          aria-pressed={activeView === "analysis"}
          onClick={() => onChangeView("analysis")}
        >
          <span>Analyze</span>
          {objectCount > 0 && (
            <span className="analysis-tab-count" title="JSON objects">
              {objectCount}
            </span>
          )}
        </button>
      </div>

      <span className="topbar-sep" aria-hidden="true" />

      <div className="topbar-more" ref={menuContainerRef}>
        <button
          ref={menuButtonRef}
          className="topbar-more-button"
          type="button"
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label="More actions"
          title="More actions"
          onClick={() => setIsMenuOpen((current) => !current)}
        >
          <MoreIcon />
        </button>

        {isMenuOpen && (
          <div className="topbar-menu" role="menu" aria-label="Document actions">
            <div className="topbar-menu-status">
              <span className={`status-mark${parseError ? " is-error" : ""}`} aria-hidden="true" />
              <span>
                {parseError
                  ? `Error · ${parseError.line}:${parseError.column}`
                  : "Valid JSON"}
              </span>
              <span className="topbar-menu-meta">
                {lineCount} {lineCount === 1 ? "line" : "lines"}
              </span>
            </div>

            <div className="topbar-menu-divider" />

            <button
              className="topbar-menu-item"
              type="button"
              role="menuitem"
              disabled={Boolean(parseError)}
              onClick={() => runMenuAction(onBeautify)}
            >
              Beautify JSON
            </button>
            <button
              className="topbar-menu-item"
              type="button"
              role="menuitem"
              disabled={Boolean(parseError)}
              onClick={() => runMenuAction(onMinify)}
            >
              Minify JSON
            </button>
            <button
              className="topbar-menu-item"
              type="button"
              role="menuitem"
              onClick={() => runMenuAction(onCopy)}
            >
              <span>Copy JSON</span>
              {copyStatus && <span className="topbar-menu-hint">{copyStatus}</span>}
            </button>

            <div className="topbar-menu-divider" />

            <button
              className="topbar-menu-item"
              type="button"
              role="menuitem"
              onClick={() => runMenuAction(onOpenFile)}
            >
              Open file…
            </button>
            <button
              className="topbar-menu-item"
              type="button"
              role="menuitem"
              onClick={() => runMenuAction(onDownload)}
            >
              Save JSON
            </button>
            {canUndo && (
              <button
                className="topbar-menu-item"
                type="button"
                role="menuitem"
                onClick={() => runMenuAction(onUndo)}
              >
                Undo last change
              </button>
            )}

            <div className="topbar-menu-divider" />

            <div className="topbar-menu-section-label">Samples</div>
            {JSON_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                className="topbar-menu-item"
                type="button"
                role="menuitem"
                onClick={() => runMenuAction(() => onLoadSample(sample))}
              >
                <span>{sample.label}</span>
                <span className="topbar-menu-hint">{sample.detail}</span>
              </button>
            ))}

            <div className="topbar-menu-divider" />

            <button
              className="topbar-menu-item is-danger"
              type="button"
              role="menuitem"
              onClick={() => runMenuAction(onNewEmpty)}
            >
              New / Clear to Launchpad
            </button>

            <div className="topbar-menu-footer">
              <span className="local-only-mark" aria-hidden="true" />
              <span>Local only · No server uploads</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
