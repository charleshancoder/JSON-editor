import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import DatasetAnalysis from "./DatasetAnalysis.jsx";
import JsonTree from "./JsonTree.jsx";
import Launchpad from "./Launchpad.jsx";
import SourceDrawer from "./SourceDrawer.jsx";
import TopBar from "./TopBar.jsx";
import UndoToast from "./UndoToast.jsx";
import { formatJson, parseJson } from "./json.js";
import { discoverJsonObjects, discoverRecordArrays } from "./jsonAnalysis.js";
import {
  findMatchingGraphNodeIds,
  getHiddenGraphMatchCount,
  getVisibleJsonGraph,
} from "./jsonGraph.js";
import { findJsonMatches } from "./jsonSearch.js";

const savedSourceKey = "json-graph.source";
const savedPinKey = "json-graph.drawerPinned";
const defaultDrawerWidth = 440;
const JsonGraph = lazy(() => import("./JsonGraph.jsx"));

function readInitialState() {
  let initialSource = "";
  let initialPinned = false;
  try {
    initialSource = window.localStorage.getItem(savedSourceKey) ?? "";
    initialPinned = window.localStorage.getItem(savedPinKey) === "true";
  } catch {
    initialSource = "";
    initialPinned = false;
  }

  const hasDocument = initialSource.trim().length > 0;
  const parsed = hasDocument ? parseJson(initialSource) : null;
  const initialLastValid =
    parsed && !parsed.error ? { value: parsed.value } : null;

  return {
    source: initialSource,
    hasDocument,
    lastValid: initialLastValid,
    initialDrawerOpen: hasDocument && Boolean(parsed?.error),
    initialPinned,
  };
}

function isEditableElement(target) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "TEXTAREA" ||
    tag === "INPUT" ||
    target.isContentEditable ||
    Boolean(target.closest("[contenteditable='true']"))
  );
}

export default function App() {
  const initial = useMemo(() => readInitialState(), []);

  const [source, setSource] = useState(initial.source);
  const [hasDocument, setHasDocument] = useState(initial.hasDocument);
  const [lastValid, setLastValid] = useState(initial.lastValid);
  const [launchpadDraft, setLaunchpadDraft] = useState("");
  const [documentVersion, setDocumentVersion] = useState(0);

  const [isDrawerOpen, setIsDrawerOpen] = useState(initial.initialDrawerOpen);
  const [isDrawerPinned, setIsDrawerPinned] = useState(initial.initialPinned);
  const [drawerWidth, setDrawerWidth] = useState(defaultDrawerWidth);
  const [focusErrorRequest, setFocusErrorRequest] = useState({ version: 0 });

  const [activeDataView, setActiveDataView] = useState("graph");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [expandedArrayIds, setExpandedArrayIds] = useState(() => new Set());
  const [selectedDatasetKey, setSelectedDatasetKey] = useState("");
  const [selectedObjectKey, setSelectedObjectKey] = useState("");
  const [treeExpansion, setTreeExpansion] = useState({
    type: null,
    version: 0,
  });

  const [copyStatus, setCopyStatus] = useState("");
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const dragDepthRef = useRef(0);
  const copyTimerRef = useRef(null);
  const toastIdRef = useRef(0);

  const parsed = useMemo(() => parseJson(source), [source]);

  // Keep the last valid parsed JSON snapshot while the user edits invalid JSON.
  useEffect(() => {
    if (hasDocument && !parsed.error) {
      setLastValid({ value: parsed.value });
    }
  }, [hasDocument, parsed]);

  const effectiveError = hasDocument ? parsed.error : null;
  const activeValue = !parsed.error && hasDocument ? parsed.value : lastValid?.value;
  const hasRenderableValue =
    (hasDocument && !parsed.error) || lastValid !== null;

  const datasets = useMemo(
    () => (hasRenderableValue ? discoverRecordArrays(activeValue) : []),
    [hasRenderableValue, activeValue],
  );
  const objects = useMemo(
    () => (hasRenderableValue ? discoverJsonObjects(activeValue) : []),
    [hasRenderableValue, activeValue],
  );
  const selectedDataset =
    datasets.find((dataset) => dataset.pathKey === selectedDatasetKey) ??
    datasets[0] ??
    null;
  const selectedObject =
    objects.find((object) => object.pathKey === selectedObjectKey) ??
    objects[0] ??
    null;

  const trimmedSearch = searchQuery.trim();
  const treeMatches = useMemo(
    () =>
      hasRenderableValue && activeDataView === "tree"
        ? findJsonMatches(activeValue, searchQuery)
        : [],
    [hasRenderableValue, activeDataView, activeValue, searchQuery],
  );
  const currentMatchIndex =
    treeMatches.length > 0 ? activeMatchIndex % treeMatches.length : 0;

  const graphSearchStats = useMemo(() => {
    if (!hasRenderableValue || activeDataView !== "graph" || !trimmedSearch) {
      return { matchCount: 0, hiddenCount: 0 };
    }
    const { nodes } = getVisibleJsonGraph(activeValue, expandedArrayIds);
    const matches = findMatchingGraphNodeIds(nodes, trimmedSearch);
    const hiddenCount = getHiddenGraphMatchCount(
      activeValue,
      expandedArrayIds,
      trimmedSearch,
    );
    return { matchCount: matches.size, hiddenCount };
  }, [hasRenderableValue, activeDataView, activeValue, expandedArrayIds, trimmedSearch]);

  const searchStatusText = useMemo(() => {
    if (activeDataView === "tree") {
      return treeMatches.length > 0
        ? `${currentMatchIndex + 1} / ${treeMatches.length}`
        : "0 matches";
    }
    if (activeDataView === "graph") {
      return `${graphSearchStats.matchCount} ${
        graphSearchStats.matchCount === 1 ? "match" : "matches"
      }${
        graphSearchStats.hiddenCount > 0
          ? ` · ${graphSearchStats.hiddenCount} hidden`
          : ""
      }`;
    }
    return "";
  }, [activeDataView, treeMatches.length, currentMatchIndex, graphSearchStats]);

  const lineCount = source.split("\n").length;

  useEffect(() => {
    try {
      if (!hasDocument || source === "") {
        window.localStorage.removeItem(savedSourceKey);
      } else {
        window.localStorage.setItem(savedSourceKey, source);
      }
    } catch {
      // Storage may be unavailable in private or restricted browser contexts.
    }
  }, [hasDocument, source]);

  useEffect(() => {
    try {
      window.localStorage.setItem(savedPinKey, String(isDrawerPinned));
    } catch {
      // Ignore storage errors.
    }
  }, [isDrawerPinned]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, canUndo = false) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, canUndo });
  }, []);

  const captureUndo = useCallback(() => {
    setUndoSnapshot({
      source,
      hasDocument,
      lastValid,
      isDrawerOpen,
      activeDataView,
      expandedArrayIds: new Set(expandedArrayIds),
    });
  }, [source, hasDocument, lastValid, isDrawerOpen, activeDataView, expandedArrayIds]);

  const handleUndo = useCallback(() => {
    if (!undoSnapshot) return;
    setSource(undoSnapshot.source);
    setHasDocument(undoSnapshot.hasDocument);
    setLastValid(undoSnapshot.lastValid);
    setIsDrawerOpen(undoSnapshot.isDrawerOpen);
    setActiveDataView(undoSnapshot.activeDataView);
    setExpandedArrayIds(
      undoSnapshot.expandedArrayIds
        ? new Set(undoSnapshot.expandedArrayIds)
        : new Set(),
    );
    setLaunchpadDraft("");
    setUndoSnapshot(null);
    setToast(null);
    setDocumentVersion((v) => v + 1);
  }, [undoSnapshot]);

  const replaceDocument = useCallback(
    (nextSource, { label, fromLaunchpad = false, openDrawerOnError = true } = {}) => {
      const nextParsed = parseJson(nextSource);

      if (fromLaunchpad && nextParsed.error) {
        setLaunchpadDraft(nextSource);
        return;
      }

      if (hasDocument) {
        captureUndo();
      } else {
        setUndoSnapshot({
          source: "",
          hasDocument: false,
          lastValid: null,
          isDrawerOpen: false,
          activeDataView: "graph",
          expandedArrayIds: new Set(),
        });
      }

      setSource(nextSource);
      setHasDocument(true);
      setLaunchpadDraft("");
      setSearchQuery("");
      setActiveMatchIndex(0);
      setCopyStatus("");
      setExpandedArrayIds(new Set());
      setDocumentVersion((v) => v + 1);

      if (!nextParsed.error) {
        setLastValid({ value: nextParsed.value });
        if (fromLaunchpad) {
          setActiveDataView("graph");
          setIsDrawerOpen(false);
        }
        if (label) {
          showToast(label, hasDocument);
        }
      } else if (openDrawerOnError) {
        setIsDrawerOpen(true);
        setFocusErrorRequest((r) => ({ version: r.version + 1 }));
        if (label) {
          showToast(`${label} (invalid JSON) — last valid view kept`, true);
        }
      }
    },
    [hasDocument, captureUndo, showToast],
  );

  const openRawFromLaunchpad = useCallback((rawText) => {
    setUndoSnapshot({
      source: "",
      hasDocument: false,
      lastValid: null,
      isDrawerOpen: false,
      activeDataView: "graph",
      expandedArrayIds: new Set(),
    });
    setSource(rawText);
    setHasDocument(true);
    setLaunchpadDraft("");
    setIsDrawerOpen(true);
    setActiveDataView("graph");
    setFocusErrorRequest((r) => ({ version: r.version + 1 }));
  }, []);

  const readAndLoadFile = useCallback(
    (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        replaceDocument(text, {
          label: `Loaded ${file.name}`,
          fromLaunchpad: !hasDocument,
          openDrawerOnError: true,
        });
      };
      reader.readAsText(file);
    },
    [hasDocument, replaceDocument],
  );

  // Global paste listener (when focus is not inside an editable field).
  useEffect(() => {
    function handleWindowPaste(event) {
      if (isEditableElement(event.target)) return;
      const text = event.clipboardData?.getData("text/plain");
      if (!text || !text.trim()) return;

      const nextParsed = parseJson(text);
      if (!hasDocument) {
        if (!nextParsed.error) {
          event.preventDefault();
          replaceDocument(text, {
            label: "Loaded JSON from clipboard",
            fromLaunchpad: true,
          });
        } else {
          event.preventDefault();
          setLaunchpadDraft(text);
        }
        return;
      }

      event.preventDefault();
      replaceDocument(text, {
        label: nextParsed.error
          ? "Pasted text"
          : "Replaced JSON from clipboard",
        fromLaunchpad: false,
        openDrawerOnError: true,
      });
    }

    window.addEventListener("paste", handleWindowPaste);
    return () => window.removeEventListener("paste", handleWindowPaste);
  }, [hasDocument, replaceDocument]);

  // Global drag-and-drop listener for JSON files.
  useEffect(() => {
    function hasFiles(event) {
      return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    function handleDragEnter(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFile(true);
    }

    function handleDragOver(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    }

    function handleDragLeave(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingFile(false);
      }
    }

    function handleDrop(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);

      const file = event.dataTransfer?.files?.[0];
      if (file) readAndLoadFile(file);
    }

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [readAndLoadFile]);

  // Workspace keyboard shortcuts: Ctrl/Cmd+E toggle drawer, Ctrl/Cmd+K or / focus search, Ctrl/Cmd+Z undo outside inputs.
  useEffect(() => {
    if (!hasDocument) return undefined;

    function handleKeyDown(event) {
      const mod = event.metaKey || event.ctrlKey;
      const inEditable = isEditableElement(event.target);

      if (mod && event.key.toLowerCase() === "e") {
        event.preventDefault();
        setIsDrawerOpen((current) => !current);
        return;
      }

      if (
        (mod && event.key.toLowerCase() === "k") ||
        (!inEditable && !mod && event.key === "/")
      ) {
        if (activeDataView === "graph" || activeDataView === "tree") {
          event.preventDefault();
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
        return;
      }

      if (
        mod &&
        !event.shiftKey &&
        event.key.toLowerCase() === "z" &&
        !inEditable &&
        undoSnapshot
      ) {
        event.preventDefault();
        handleUndo();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasDocument, activeDataView, undoSnapshot, handleUndo]);

  function handleFileInputChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    readAndLoadFile(file);
    event.target.value = "";
  }

  function applyFormatting(indentation) {
    if (parsed.error) return;
    setSource(formatJson(source, indentation));
  }

  async function copySource() {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    try {
      await navigator.clipboard.writeText(source);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Copy unavailable");
    }
    copyTimerRef.current = window.setTimeout(() => setCopyStatus(""), 2500);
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

  function handleNewEmpty() {
    captureUndo();
    setSource("");
    setHasDocument(false);
    setLastValid(null);
    setLaunchpadDraft("");
    setIsDrawerOpen(false);
    setSearchQuery("");
    setActiveMatchIndex(0);
    setCopyStatus("");
    setExpandedArrayIds(new Set());
    showToast("Cleared document", true);
  }

  function handleClearInDrawer() {
    captureUndo();
    setSource("");
    setSearchQuery("");
    setActiveMatchIndex(0);
    setCopyStatus("");
    showToast("Cleared editor text", true);
  }

  function handleToggleArray(id) {
    setExpandedArrayIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleToggleAllArrays(ids) {
    setExpandedArrayIds(new Set(ids));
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

  function handleSearchKeyDown(event) {
    if (event.key === "Escape" && searchQuery) {
      event.preventDefault();
      setSearchQuery("");
      setActiveMatchIndex(0);
      return;
    }

    if (
      event.key === "Enter" &&
      activeDataView === "tree" &&
      treeMatches.length > 0
    ) {
      event.preventDefault();
      setActiveMatchIndex(
        (current) =>
          (current + (event.shiftKey ? -1 : 1) + treeMatches.length) %
          treeMatches.length,
      );
    }
  }

  function jumpToError() {
    setIsDrawerOpen(true);
    setFocusErrorRequest((r) => ({ version: r.version + 1 }));
  }

  return (
    <div className="app-root">
      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept=".json,application/json,text/json"
        onChange={handleFileInputChange}
      />

      {!hasDocument ? (
        <Launchpad
          draftSource={launchpadDraft}
          onDraftChange={setLaunchpadDraft}
          onLoadJson={(text, opts) =>
            replaceDocument(text, { ...opts, fromLaunchpad: true })
          }
          onOpenRawSource={openRawFromLaunchpad}
          onFileSelected={readAndLoadFile}
          isDraggingFile={isDraggingFile}
        />
      ) : (
        <div className="loaded-shell">
          <TopBar
            isDrawerOpen={isDrawerOpen}
            onToggleDrawer={() => setIsDrawerOpen((current) => !current)}
            parseError={effectiveError}
            searchInputRef={searchInputRef}
            searchQuery={searchQuery}
            onSearchChange={(value) => {
              setSearchQuery(value);
              setActiveMatchIndex(0);
            }}
            onSearchKeyDown={handleSearchKeyDown}
            searchStatusText={searchStatusText}
            activeView={activeDataView}
            onChangeView={setActiveDataView}
            objectCount={objects.length}
            lineCount={lineCount}
            copyStatus={copyStatus}
            canUndo={Boolean(undoSnapshot)}
            onUndo={handleUndo}
            onBeautify={() => applyFormatting(2)}
            onMinify={() => applyFormatting(0)}
            onCopy={copySource}
            onOpenFile={() => fileInputRef.current?.click()}
            onDownload={downloadSource}
            onLoadSample={(sample) =>
              replaceDocument(sample.source, {
                label: `Loaded sample: ${sample.label}`,
              })
            }
            onNewEmpty={handleNewEmpty}
          />

          <div
            className={`workspace-stage${isDrawerOpen && isDrawerPinned ? " is-split" : ""}`}
          >
            <SourceDrawer
              isOpen={isDrawerOpen}
              isPinned={isDrawerPinned}
              width={drawerWidth}
              onWidthChange={setDrawerWidth}
              onTogglePin={() => setIsDrawerPinned((current) => !current)}
              onClose={() => setIsDrawerOpen(false)}
              source={source}
              onSourceChange={setSource}
              parseError={effectiveError}
              hasLastValid={lastValid !== null}
              copyStatus={copyStatus}
              onBeautify={() => applyFormatting(2)}
              onMinify={() => applyFormatting(0)}
              onCopy={copySource}
              onDownload={downloadSource}
              onOpenFile={() => fileInputRef.current?.click()}
              onClear={handleClearInDrawer}
              focusErrorRequest={focusErrorRequest}
            />

            <main className="stage-viewport" aria-label="JSON inspection view">
              {effectiveError && lastValid !== null && !isDrawerOpen && (
                <div className="stale-snapshot-banner" role="alert">
                  <span className="status-mark is-error" aria-hidden="true" />
                  <span>
                    Parse error at {effectiveError.line}:{effectiveError.column} — showing last valid snapshot
                  </span>
                  <button
                    className="stale-snapshot-action"
                    type="button"
                    onClick={jumpToError}
                  >
                    Fix in editor
                  </button>
                </div>
              )}

              {!hasRenderableValue ? (
                <div className="stage-empty">
                  <span className="empty-mark" aria-hidden="true">
                    !
                  </span>
                  <p>Waiting for valid JSON.</p>
                  <span>Fix the parse error in the Source drawer to render the graph.</span>
                  {!isDrawerOpen && (
                    <button
                      className="btn-secondary"
                      type="button"
                      onClick={jumpToError}
                    >
                      Open Source drawer
                    </button>
                  )}
                </div>
              ) : activeDataView === "tree" ? (
                <div className="tree-viewport">
                  <div className="tree-viewport-inner">
                    <div className="tree-toolbar">
                      <span className="toolbar-label">
                        STRUCTURE ·{" "}
                        {Array.isArray(activeValue)
                          ? `${activeValue.length} root items`
                          : activeValue !== null && typeof activeValue === "object"
                            ? `${Object.keys(activeValue).length} root keys`
                            : "1 root value"}
                      </span>
                      <div className="tree-toolbar-actions">
                        <button
                          className="search-button"
                          type="button"
                          onClick={() => requestTreeExpansion("expand")}
                        >
                          Expand all
                        </button>
                        <button
                          className="search-button"
                          type="button"
                          onClick={() => requestTreeExpansion("collapse")}
                        >
                          Collapse all
                        </button>
                      </div>
                    </div>
                    <JsonTree
                      value={activeValue}
                      searchQuery={searchQuery}
                      matches={treeMatches}
                      activeMatchIndex={currentMatchIndex}
                      expansionRequest={treeExpansion}
                    />
                  </div>
                </div>
              ) : activeDataView === "analysis" ? (
                <div className="analysis-viewport">
                  <div className="analysis-viewport-inner">
                    {selectedDataset || selectedObject ? (
                      <DatasetAnalysis
                        datasets={datasets}
                        selectedDataset={selectedDataset}
                        onSelectDataset={setSelectedDatasetKey}
                        objects={objects}
                        selectedObject={selectedObject}
                        onSelectObject={setSelectedObjectKey}
                      />
                    ) : (
                      <div className="analysis-empty-state">
                        <span className="analysis-empty-mark" aria-hidden="true">
                          ∑
                        </span>
                        <h2>No objects found</h2>
                        <p>
                          This JSON contains no objects to inspect or record arrays to profile.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="stage-empty" role="status">
                      <p>Loading graph visualization…</p>
                    </div>
                  }
                >
                  <JsonGraph
                    value={activeValue}
                    searchQuery={searchQuery}
                    expandedArrayIds={expandedArrayIds}
                    onToggleArray={handleToggleArray}
                    onToggleAllArrays={handleToggleAllArrays}
                    layoutKey={isDrawerOpen && isDrawerPinned ? "split" : "full"}
                    documentVersion={documentVersion}
                  />
                </Suspense>
              )}
            </main>
          </div>
        </div>
      )}

      {isDraggingFile && (
        <div className="global-drop-overlay" aria-hidden="true">
          <div className="global-drop-frame">
            <span className="global-drop-mark">{"{}"}</span>
            <strong>Drop JSON file to load</strong>
            <span>
              {hasDocument
                ? "Replaces current document · Undo available · Stays local"
                : "Processed entirely in your browser"}
            </span>
          </div>
        </div>
      )}

      <UndoToast
        toast={toast}
        onUndo={handleUndo}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
