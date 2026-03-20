import { create } from "zustand";
import {
  defaultFilters,
  defaultSort,
  type HarDocumentRecord,
  type HarTabRecord,
  type ImportedHarDocument,
  type ImportStage,
  type InspectorSection,
  type RestoredWorkspace,
  type SortDirection
} from "./types";
import { deleteHarTab, persistImportedHar, restoreWorkspace, updateTabRecord, updateUiState } from "./lib/storage";

type WorkspaceState = {
  tabs: HarTabRecord[];
  documents: Record<string, HarDocumentRecord>;
  activeTabId: string | null;
  importStage: ImportStage;
  importError: string | null;
  restoreErrors: string[];
  isHydrated: boolean;
  setImportStage: (stage: ImportStage) => void;
  setImportError: (message: string | null) => void;
  hydrateWorkspace: () => Promise<void>;
  addImportedDocument: (doc: ImportedHarDocument) => Promise<void>;
  closeTab: (tabId: string) => Promise<void>;
  setActiveTab: (tabId: string) => Promise<void>;
  updateSearch: (tabId: string, query: string) => Promise<void>;
  updateSelectedEntry: (tabId: string, entryId: string | null) => Promise<void>;
  updateInspectorSection: (tabId: string, section: InspectorSection) => Promise<void>;
  updateSort: (tabId: string, field: HarTabRecord["sort"]["field"]) => Promise<void>;
  updateFilters: (tabId: string, patch: Partial<HarTabRecord["activeFilters"]>) => Promise<void>;
  clearRestoreError: (message: string) => void;
};

const getUpdatedTabs = (tabs: HarTabRecord[], tabId: string, mapper: (tab: HarTabRecord) => HarTabRecord) =>
  tabs.map((tab) => (tab.id === tabId ? mapper(tab) : tab));

const persistWorkspaceUi = async (tabs: HarTabRecord[], activeTabId: string | null) => {
  await updateUiState({
    activeTabId,
    tabOrder: tabs.map((tab) => tab.id)
  });
};

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  tabs: [],
  documents: {},
  activeTabId: null,
  importStage: "idle",
  importError: null,
  restoreErrors: [],
  isHydrated: false,
  setImportStage: (stage) => set({ importStage: stage }),
  setImportError: (message) => set({ importError: message }),
  hydrateWorkspace: async () => {
    try {
      const restored: RestoredWorkspace = await restoreWorkspace();
      const orderedTabs =
        restored.uiState.tabOrder.length > 0
          ? restored.uiState.tabOrder
              .map((id) => restored.tabs.find((tab) => tab.id === id))
              .filter((tab): tab is HarTabRecord => Boolean(tab))
          : restored.tabs;

      set({
        tabs: orderedTabs,
        documents: restored.documents,
        activeTabId: restored.uiState.activeTabId,
        restoreErrors: restored.restoreErrors,
        isHydrated: true
      });
    } catch (error) {
      set({
        restoreErrors: [
          error instanceof Error ? error.message : "IndexedDB is unavailable in this browser environment."
        ],
        isHydrated: true
      });
    }
  },
  addImportedDocument: async (doc) => {
    await persistImportedHar(doc);
    set((state) => ({
      tabs: [...state.tabs, doc.tab],
      documents: { ...state.documents, [doc.tab.id]: doc.document },
      activeTabId: doc.tab.id,
      importError: null,
      importStage: "idle"
    }));
  },
  closeTab: async (tabId) => {
    await deleteHarTab(tabId);
    set((state) => {
      const removedIndex = state.tabs.findIndex((tab) => tab.id === tabId);
      const nextTabs = state.tabs.filter((tab) => tab.id !== tabId);
      const fallbackTab = nextTabs[Math.max(0, removedIndex - 1)] ?? nextTabs[0] ?? null;
      void persistWorkspaceUi(nextTabs, state.activeTabId === tabId ? fallbackTab?.id ?? null : state.activeTabId);

      const nextDocuments = { ...state.documents };
      delete nextDocuments[tabId];

      return {
        tabs: nextTabs,
        documents: nextDocuments,
        activeTabId: state.activeTabId === tabId ? fallbackTab?.id ?? null : state.activeTabId
      };
    });
  },
  setActiveTab: async (tabId) => {
    set({ activeTabId: tabId });
    await persistWorkspaceUi(get().tabs, tabId);
  },
  updateSearch: async (tabId, query) => {
    const currentTab = get().tabs.find((tab) => tab.id === tabId);
    if (!currentTab) {
      return;
    }

    const updatedTab = { ...currentTab, searchQuery: query, updatedAt: new Date().toISOString() };
    set((state) => ({ tabs: getUpdatedTabs(state.tabs, tabId, () => updatedTab) }));
    await updateTabRecord(updatedTab);
  },
  updateSelectedEntry: async (tabId, entryId) => {
    const currentTab = get().tabs.find((tab) => tab.id === tabId);
    if (!currentTab) {
      return;
    }

    const updatedTab = { ...currentTab, selectedEntryId: entryId, updatedAt: new Date().toISOString() };
    set((state) => ({ tabs: getUpdatedTabs(state.tabs, tabId, () => updatedTab) }));
    await updateTabRecord(updatedTab);
  },
  updateInspectorSection: async (tabId, section) => {
    const currentTab = get().tabs.find((tab) => tab.id === tabId);
    if (!currentTab) {
      return;
    }

    const updatedTab = { ...currentTab, inspectorSection: section, updatedAt: new Date().toISOString() };
    set((state) => ({ tabs: getUpdatedTabs(state.tabs, tabId, () => updatedTab) }));
    await updateTabRecord(updatedTab);
  },
  updateSort: async (tabId, field) => {
    const currentTab = get().tabs.find((tab) => tab.id === tabId);
    if (!currentTab) {
      return;
    }

    const nextDirection: SortDirection =
      currentTab.sort.field === field ? (currentTab.sort.direction === "asc" ? "desc" : "asc") : "asc";
    const updatedTab = {
      ...currentTab,
      sort: { field, direction: nextDirection },
      updatedAt: new Date().toISOString()
    };
    set((state) => ({ tabs: getUpdatedTabs(state.tabs, tabId, () => updatedTab) }));
    await updateTabRecord(updatedTab);
  },
  updateFilters: async (tabId, patch) => {
    const currentTab = get().tabs.find((tab) => tab.id === tabId);
    if (!currentTab) {
      return;
    }

    const updatedTab = {
      ...currentTab,
      activeFilters: { ...currentTab.activeFilters, ...patch },
      updatedAt: new Date().toISOString()
    };
    set((state) => ({ tabs: getUpdatedTabs(state.tabs, tabId, () => updatedTab) }));
    await updateTabRecord(updatedTab);
  },
  clearRestoreError: (message) =>
    set((state) => ({
      restoreErrors: state.restoreErrors.filter((error) => error !== message)
    }))
}));

export const resetStore = () => {
  useWorkspaceStore.setState({
    tabs: [],
    documents: {},
    activeTabId: null,
    importStage: "idle",
    importError: null,
    restoreErrors: [],
    isHydrated: false
  });
};

export const createDraftTab = (title: string): HarTabRecord => ({
  id: crypto.randomUUID(),
  title,
  sourceFileName: title,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  entryCount: 0,
  selectedEntryId: null,
  inspectorSection: "overview",
  activeFilters: defaultFilters(),
  searchQuery: "",
  sort: defaultSort(),
  summary: {
    totalRequests: 0,
    failedRequests: 0,
    totalTransferredBytes: 0,
    totalDurationMs: 0,
    slowestEntryIds: []
  }
});
