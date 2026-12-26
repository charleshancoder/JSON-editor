import React, { useEffect, useRef } from "react";
import { getSourceOffset } from "./json.js";

function PinIcon({ filled }) {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 16 16"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.5 2.5h5l-.75 4 2.25 2v1.25H4V8.5l2.25-2-.75-4Z" />
      <path d="M8 9.75V14" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3.75 3.75 12.25 12.25M12.25 3.75 3.75 12.25" />
    </svg>
  );
}

export default function SourceDrawer({
  isOpen,
  isPinned,
  width,
  onWidthChange,
  onTogglePin,
  onClose,
  source,
  onSourceChange,
  parseError,
  hasLastValid,
  copyStatus,
  onBeautify,
  onMinify,
  onCopy,
  onDownload,
  onOpenFile,
  onClear,
  focusErrorRequest,
}) {
  const textareaRef = useRef(null);
  const gutterLinesRef = useRef(null);
  const resizingRef = useRef(false);
  const lineCount = source.split("\n").length;

  useEffect(() => {
    if (!isOpen || !focusErrorRequest?.version || !parseError) return;
    const offset =
      parseError.offset ??
      getSourceOffset(source, parseError.line, parseError.column);
    textareaRef.current?.focus();
    textareaRef.current?.setSelectionRange(offset, offset);
  }, [focusErrorRequest, isOpen, parseError, source]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (!focusErrorRequest?.version) {
        textareaRef.current?.focus();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isPinned) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPinned, onClose]);

  useEffect(() => {
    function handlePointerMove(event) {
      if (!resizingRef.current) return;
      const nextWidth = Math.min(
        Math.max(event.clientX, 280),
        Math.floor(window.innerWidth * 0.72),
      );
      onWidthChange(nextWidth);
    }

    function handlePointerUp() {
      if (!resizingRef.current) return;
      resizingRef.current = false;
      document.body.classList.remove("is-resizing-split");
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      document.body.classList.remove("is-resizing-split");
    };
  }, [onWidthChange]);

  function startResize(event) {
    event.preventDefault();
    resizingRef.current = true;
    document.body.classList.add("is-resizing-split");
  }

  function syncGutterScroll(event) {
    if (gutterLinesRef.current) {
      gutterLinesRef.current.style.transform = `translateY(-${event.currentTarget.scrollTop}px)`;
    }
  }

  function focusParseError() {
    if (!parseError) return;
    const offset =
      parseError.offset ??
      getSourceOffset(source, parseError.line, parseError.column);
    textareaRef.current?.focus();
    textareaRef.current?.setSelectionRange(offset, offset);
  }

  if (!isOpen) return null;

  return (
    <>
      {!isPinned && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        className={`source-drawer${isPinned ? " is-pinned" : " is-overlay"}`}
        style={isPinned ? { width: `${width}px` } : undefined}
        role={isPinned ? "region" : "dialog"}
        aria-modal={isPinned ? undefined : "false"}
        aria-label="JSON source editor"
      >
        <div className="drawer-header">
          <div className="drawer-title-group">
            <span className="toolbar-label">SOURCE</span>
            <span
              className={`drawer-status ${parseError ? "status-error" : "status-valid"}`}
              role="status"
              aria-live="polite"
            >
              <span className="status-mark" aria-hidden="true" />
              {parseError
                ? `Error · ${parseError.line}:${parseError.column}`
                : "Valid"}
            </span>
          </div>

          <div className="drawer-window-actions">
            <button
              className={`drawer-icon-button${isPinned ? " is-active" : ""}`}
              type="button"
              aria-pressed={isPinned}
              aria-label={isPinned ? "Unpin drawer to overlay" : "Pin drawer side-by-side"}
              title={isPinned ? "Unpin to slide-over" : "Pin split view"}
              onClick={onTogglePin}
            >
              <PinIcon filled={isPinned} />
            </button>
            <button
              className="drawer-icon-button"
              type="button"
              aria-label="Close source drawer"
              title="Close (Esc)"
              onClick={onClose}
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="drawer-toolbar" aria-label="Source actions">
          <div className="format-actions">
            <button className="format-button" type="button" onClick={onOpenFile}>
              Open
            </button>
            <button
              className="format-button"
              type="button"
              onClick={onBeautify}
              disabled={Boolean(parseError)}
            >
              Beautify
            </button>
            <button
              className="format-button"
              type="button"
              onClick={onMinify}
              disabled={Boolean(parseError)}
            >
              Minify
            </button>
            <button
              className="format-button"
              type="button"
              onClick={onCopy}
              aria-label="Copy JSON source"
            >
              Copy
            </button>
            <button className="format-button" type="button" onClick={onDownload}>
              Save
            </button>
            <button
              className="format-button"
              type="button"
              onClick={onClear}
              disabled={source.length === 0}
            >
              Clear
            </button>
          </div>
        </div>

        <label className="visually-hidden" htmlFor="json-source">
          JSON source editor
        </label>
        <div className="drawer-editor">
          <div className="source-gutter" aria-hidden="true">
            <div ref={gutterLinesRef} className="source-gutter-lines">
              {Array.from({ length: lineCount }, (_, index) => {
                const lineNumber = index + 1;
                const isErrorLine = parseError?.line === lineNumber;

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
            ref={textareaRef}
            id="json-source"
            className="drawer-source-input"
            value={source}
            onChange={(event) => onSourceChange(event.target.value)}
            onScroll={syncGutterScroll}
            spellCheck="false"
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            aria-invalid={Boolean(parseError)}
            aria-describedby={parseError ? "parse-error" : "source-help"}
          />
        </div>

        {parseError ? (
          <div id="parse-error" className="drawer-footer error-message" role="alert">
            <div className="drawer-error-line">
              {parseError.line ? (
                <button
                  className="error-location"
                  type="button"
                  onClick={focusParseError}
                  aria-label={`Jump to error at line ${parseError.line}, column ${parseError.column}`}
                >
                  Line {parseError.line}, column {parseError.column}
                </button>
              ) : null}
              {parseError.locationIsFallback ? (
                <span>Approximate location. </span>
              ) : null}
              <span>{parseError.message}</span>
            </div>
            {hasLastValid && (
              <p className="drawer-error-hint">
                Keeping the last valid view rendered while you fix this.
              </p>
            )}
          </div>
        ) : (
          <p id="source-help" className="drawer-footer">
            {lineCount} {lineCount === 1 ? "line" : "lines"} · Saved locally
            {copyStatus ? ` · ${copyStatus}` : ""}
          </p>
        )}

        {isPinned && (
          <div
            className="drawer-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize source editor"
            onPointerDown={startResize}
          />
        )}
      </aside>
    </>
  );
}
