import { useEffect, useMemo, useRef, useState } from "react";
import { ImportDropzone } from "./components/ImportDropzone";
import { TabBar } from "./components/TabBar";
import { SummaryStrip } from "./components/SummaryStrip";
import { EntryList } from "./components/EntryList";
import { DetailInspector } from "./components/DetailInspector";
import { parseHarFile } from "./lib/harImportService";
import { defaultFilters, defaultSort } from "./types";
import { searchEntries } from "./lib/har";
import { useWorkspaceStore } from "./store";

const progressLabel: Record<string, string> = {
  idle: "",
  reading: "Reading file",
  parsing: "Validating HAR payload",
  indexing: "Indexing requests for search",
  persisting: "Saving tab in browser storage"
};

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const {
    tabs,
    documents,
    activeTabId,
    importStage,
    importError,
    restoreErrors,
    isHydrated,
    setImportStage,
    setImportError,
    hydrateWorkspace,
    addImportedDocument,
    closeTab,
    setActiveTab,
    updateSearch,
    updateSelectedEntry,
    updateInspectorSection,
    updateSort,
    updateFilters,
    clearRestoreError
  } = useWorkspaceStore();

  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("har-manager-theme");
    if (storedTheme === "light" || storedTheme === "dark") {
      setTheme(storedTheme);
      return;
    }

    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(prefersDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("har-manager-theme", theme);
  }, [theme]);

  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? null;
  const activeDocument = activeTab ? documents[activeTab.id] : null;

  const filteredEntries = useMemo(() => {
    if (!activeTab || !activeDocument) {
      return [];
    }

    return searchEntries(
      activeDocument.entries,
      activeTab.searchQuery,
      activeTab.activeFilters,
      activeTab.sort
    );
  }, [activeDocument, activeTab]);

  const selectedEntry =
    filteredEntries.find((entry) => entry.id === activeTab?.selectedEntryId) ??
    activeDocument?.entries.find((entry) => entry.id === activeTab?.selectedEntryId) ??
    null;

  const methodOptions = useMemo(() => {
    if (!activeDocument) {
      return [];
    }

    return [...new Set(activeDocument.entries.map((entry) => entry.method))].sort();
  }, [activeDocument]);

  const resourceOptions = useMemo(() => {
    if (!activeDocument) {
      return [];
    }

    return [...new Set(activeDocument.entries.map((entry) => entry.resourceType))].sort();
  }, [activeDocument]);

  const handleImport = async (file: File) => {
    if (!file.name.endsWith(".har") && file.type !== "application/json") {
      setImportError(`"${file.name}" does not look like a HAR export.`);
      return;
    }

    try {
      setImportError(null);
      setImportStage("reading");
      setImportStage("parsing");
      const imported = await parseHarFile(file);
      setImportStage("indexing");
      await Promise.resolve();
      setImportStage("persisting");
      await addImportedDocument(imported);
    } catch (error) {
      setImportStage("idle");
      setImportError(error instanceof Error ? error.message : `Unable to import "${file.name}".`);
    }
  };

  if (!isHydrated) {
    return <main className="app-shell loading-state">Restoring workspace…</main>;
  }

  return (
    <main className="app-shell">
      <input
        ref={fileInputRef}
        hidden
        type="file"
        accept=".har,application/json"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void handleImport(file);
          }
          event.currentTarget.value = "";
        }}
      />
      <div className="app-frame">
        <div className="hero">
          <div>
            <p className="eyebrow">HAR Manager</p>
            <h1>Persistent HAR analysis in your browser.</h1>
          </div>
          <div className="hero-actions">
            <p className="hero-copy">
              Import HAR exports from DevTools, search for a request, and keep the whole session ready in tabs.
            </p>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
            >
              {theme === "light" ? "Dark mode" : "Light mode"}
            </button>
          </div>
        </div>
        {restoreErrors.map((message) => (
          <div key={message} className="banner warning">
            <span>{message}</span>
            <button type="button" onClick={() => clearRestoreError(message)}>
              Dismiss
            </button>
          </div>
        ))}
        {importError ? <div className="banner error">{importError}</div> : null}
        {importStage !== "idle" ? <div className="banner info">{progressLabel[importStage]}…</div> : null}
        {tabs.length === 0 ? (
          <ImportDropzone disabled={importStage !== "idle"} onFileSelected={(file) => void handleImport(file)} />
        ) : (
          <>
            <TabBar
              tabs={tabs}
              activeTabId={activeTabId}
              onSelectTab={(tabId) => void setActiveTab(tabId)}
              onCloseTab={(tabId) => void closeTab(tabId)}
              onImportClick={() => fileInputRef.current?.click()}
            />
            {activeTab ? <SummaryStrip summary={activeTab.summary} /> : null}
            <div className={`workspace-layout ${selectedEntry ? "has-selection" : "is-list-only"}`}>
              <EntryList
                entries={filteredEntries}
                selectedEntryId={activeTab?.selectedEntryId ?? null}
                searchQuery={activeTab?.searchQuery ?? ""}
                filters={activeTab?.activeFilters ?? defaultFilters()}
                sort={activeTab?.sort ?? defaultSort()}
                methodOptions={methodOptions}
                resourceOptions={resourceOptions}
                onSearchChange={(value) => activeTab && void updateSearch(activeTab.id, value)}
                onFiltersChange={(filters) => activeTab && void updateFilters(activeTab.id, filters)}
                onSortChange={(field) => activeTab && void updateSort(activeTab.id, field)}
                onSelectEntry={(entryId) => activeTab && void updateSelectedEntry(activeTab.id, entryId)}
              />
              {selectedEntry ? (
                <DetailInspector
                  entry={selectedEntry}
                  section={activeTab?.inspectorSection ?? "overview"}
                  onSectionChange={(section) => activeTab && void updateInspectorSection(activeTab.id, section)}
                  onClose={() => activeTab && void updateSelectedEntry(activeTab.id, null)}
                />
              ) : null}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
