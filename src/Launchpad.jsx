import React, { useMemo, useRef, useState } from "react";
import { parseJson } from "./json.js";
import { JSON_SAMPLES } from "./samples.js";

function ClipboardIcon() {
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
      <rect x="4" y="3" width="8" height="10.5" rx="1" />
      <path d="M6 3V2h4v1" />
      <path d="M6.25 7.25h3.5M6.25 9.75h2.5" />
    </svg>
  );
}

function UploadIcon() {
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
      <path d="M8 10.5V2.75" />
      <path d="M5 5.5 8 2.5l3 3" />
      <path d="M2.5 11.25v1.5A1.25 1.25 0 0 0 3.75 14h8.5a1.25 1.25 0 0 0 1.25-1.25v-1.5" />
    </svg>
  );
}

export default function Launchpad({
  draftSource,
  onDraftChange,
  onLoadJson,
  onOpenRawSource,
  onFileSelected,
  isDraggingFile,
}) {
  const [clipboardMessage, setClipboardMessage] = useState("");
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const hasDraft = draftSource.trim().length > 0;
  const parsedDraft = useMemo(
    () => (hasDraft ? parseJson(draftSource) : null),
    [draftSource, hasDraft],
  );

  function handlePaste(event) {
    const text = event.clipboardData?.getData("text/plain");
    if (!text || !text.trim()) return;

    const result = parseJson(text);
    if (!result.error) {
      event.preventDefault();
      setClipboardMessage("");
      onLoadJson(text, { label: "Loaded JSON from clipboard" });
    } else {
      setClipboardMessage("");
    }
  }

  async function handleClipboardClick() {
    setClipboardMessage("");
    if (!navigator.clipboard?.readText) {
      setClipboardMessage("Clipboard read is unavailable — paste with Ctrl+V into the box.");
      textareaRef.current?.focus();
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setClipboardMessage("Your clipboard is empty.");
        return;
      }

      const result = parseJson(text);
      if (!result.error) {
        onLoadJson(text, { label: "Loaded JSON from clipboard" });
      } else {
        onDraftChange(text);
        setClipboardMessage("");
        textareaRef.current?.focus();
      }
    } catch {
      setClipboardMessage("Clipboard access was blocked — paste with Ctrl+V into the box.");
      textareaRef.current?.focus();
    }
  }

  function handleFileInput(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    onFileSelected(file);
    event.target.value = "";
  }

  function handleKeyDown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && hasDraft) {
      event.preventDefault();
      if (!parsedDraft?.error) {
        onLoadJson(draftSource, { label: "Loaded JSON" });
      } else {
        onOpenRawSource(draftSource);
      }
    }
  }

  return (
    <main className={`launchpad${isDraggingFile ? " is-dragging" : ""}`}>
      <div className="launchpad-inner">
        <header className="launchpad-header">
          <div className="wordmark">
            <span className="wordmark-mark" aria-hidden="true">
              {"{}"}
            </span>
            <span>JSON Graph</span>
          </div>
          <span className="masthead-note">
            <span className="local-only-mark" aria-hidden="true" />
            100% client-side
          </span>
        </header>

        <section className="launchpad-stage" aria-labelledby="launchpad-title">
          <div className="launchpad-copy">
            <p className="heading-index">INTERACTIVE GRAPH · TREE · ANALYSIS</p>
            <h1 id="launchpad-title">See your JSON as a graph.</h1>
            <p className="launchpad-subtitle">
              Paste JSON, drop a file anywhere, or load a sample. Nothing leaves your browser.
            </p>
          </div>

          <div className="launchpad-card">
            <div className="launchpad-input-wrap">
              <label className="visually-hidden" htmlFor="launchpad-paste">
                Paste or type JSON
              </label>
              <textarea
                ref={textareaRef}
                id="launchpad-paste"
                className="launchpad-textarea"
                value={draftSource}
                onChange={(event) => {
                  onDraftChange(event.target.value);
                  setClipboardMessage("");
                }}
                onPaste={handlePaste}
                onKeyDown={handleKeyDown}
                placeholder={'{\n  "paste": "your JSON here",\n  "or": ["drop a .json file anywhere"]\n}'}
                spellCheck="false"
                autoCapitalize="off"
                autoCorrect="off"
                aria-invalid={Boolean(parsedDraft?.error)}
                aria-describedby="launchpad-feedback"
              />

              <div className="launchpad-actions">
                <div className="launchpad-primary-actions">
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={handleClipboardClick}
                  >
                    <ClipboardIcon />
                    Paste from clipboard
                  </button>
                  <input
                    ref={fileInputRef}
                    className="visually-hidden"
                    type="file"
                    accept=".json,application/json,text/json"
                    onChange={handleFileInput}
                  />
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadIcon />
                    Drop or open file
                  </button>
                </div>

                {hasDraft && (
                  <div className="launchpad-draft-actions">
                    {!parsedDraft?.error ? (
                      <button
                        className="btn-accent"
                        type="button"
                        onClick={() => onLoadJson(draftSource, { label: "Loaded JSON" })}
                      >
                        Visualize graph →
                      </button>
                    ) : (
                      <button
                        className="btn-secondary"
                        type="button"
                        onClick={() => onOpenRawSource(draftSource)}
                      >
                        Edit in Source drawer
                      </button>
                    )}
                    <button
                      className="btn-text"
                      type="button"
                      onClick={() => {
                        onDraftChange("");
                        setClipboardMessage("");
                        textareaRef.current?.focus();
                      }}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div id="launchpad-feedback" className="launchpad-feedback" role="status" aria-live="polite">
              {parsedDraft?.error ? (
                <span className="launchpad-error">
                  Invalid JSON
                  {parsedDraft.error.line
                    ? ` at line ${parsedDraft.error.line}, column ${parsedDraft.error.column}`
                    : ""}
                  : {parsedDraft.error.message}
                </span>
              ) : hasDraft ? (
                <span className="launchpad-valid">
                  Valid JSON · press Ctrl+Enter or click Visualize graph
                </span>
              ) : clipboardMessage ? (
                <span className="launchpad-notice">{clipboardMessage}</span>
              ) : (
                <span className="launchpad-hint">
                  Drop a <code>.json</code> file anywhere on this page or paste valid JSON to jump straight into the graph.
                </span>
              )}
            </div>
          </div>

          <div className="launchpad-samples" aria-label="Sample JSON documents">
            <span className="toolbar-label">SAMPLES</span>
            <div className="sample-chips">
              {JSON_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  className="sample-chip"
                  type="button"
                  onClick={() =>
                    onLoadJson(sample.source, {
                      label: `Loaded sample: ${sample.label}`,
                    })
                  }
                >
                  <strong>{sample.label}</strong>
                  <span>{sample.detail}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
