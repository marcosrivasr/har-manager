import { openDB, type DBSchema } from "idb";
import type {
  HarDocumentRecord,
  HarTabRecord,
  ImportedHarDocument,
  RestoredWorkspace,
  UIStateRecord
} from "../types";

type HarManagerDB = DBSchema & {
  harTabs: {
    key: string;
    value: HarTabRecord;
  };
  harDocuments: {
    key: string;
    value: HarDocumentRecord;
  };
  uiState: {
    key: string;
    value: UIStateRecord;
  };
};

const databaseName = "har-manager";
const uiStateKey = "workspace";

const getDatabase = async () =>
  openDB<HarManagerDB>(databaseName, 1, {
    upgrade(database) {
      database.createObjectStore("harTabs", { keyPath: "id" });
      database.createObjectStore("harDocuments", { keyPath: "tabId" });
      database.createObjectStore("uiState");
    }
  });

const defaultUiState = (): UIStateRecord => ({
  activeTabId: null,
  tabOrder: []
});

export const persistImportedHar = async (doc: ImportedHarDocument): Promise<{ tabId: string }> => {
  const db = await getDatabase();
  const tx = db.transaction(["harTabs", "harDocuments", "uiState"], "readwrite");

  await tx.objectStore("harTabs").put(doc.tab);
  await tx.objectStore("harDocuments").put(doc.document);

  const currentUiState = (await tx.objectStore("uiState").get(uiStateKey)) ?? defaultUiState();
  const nextTabOrder = [...currentUiState.tabOrder, doc.tab.id];

  await tx.objectStore("uiState").put(
    {
      activeTabId: doc.tab.id,
      tabOrder: nextTabOrder
    },
    uiStateKey
  );

  await tx.done;
  return { tabId: doc.tab.id };
};

export const restoreWorkspace = async (): Promise<RestoredWorkspace> => {
  const db = await getDatabase();
  const [tabs, documents, uiState] = await Promise.all([
    db.getAll("harTabs"),
    db.getAll("harDocuments"),
    db.get("uiState", uiStateKey)
  ]);

  const restoreErrors: string[] = [];
  const documentMap = Object.fromEntries(documents.map((document) => [document.tabId, document]));
  const validTabs = tabs.filter((tab) => {
    if (!documentMap[tab.id]) {
      restoreErrors.push(`Removed corrupted tab "${tab.title}" during restore.`);
      return false;
    }
    return true;
  });

  if (restoreErrors.length > 0) {
    const tx = db.transaction(["harTabs", "harDocuments", "uiState"], "readwrite");
    const validIds = new Set(validTabs.map((tab) => tab.id));
    for (const tab of tabs) {
      if (!validIds.has(tab.id)) {
        await tx.objectStore("harTabs").delete(tab.id);
        await tx.objectStore("harDocuments").delete(tab.id);
      }
    }
    const nextState: UIStateRecord = {
      activeTabId: validIds.has(uiState?.activeTabId ?? "") ? uiState?.activeTabId ?? null : validTabs[0]?.id ?? null,
      tabOrder: (uiState?.tabOrder ?? []).filter((id) => validIds.has(id))
    };
    await tx.objectStore("uiState").put(nextState, uiStateKey);
    await tx.done;
  }

  const resolvedUiState = uiState ?? defaultUiState();
  return {
    tabs: validTabs.sort((left, right) => {
      const order = (resolvedUiState.tabOrder ?? []).indexOf(left.id) - (resolvedUiState.tabOrder ?? []).indexOf(right.id);
      return order;
    }),
    documents: Object.fromEntries(validTabs.map((tab) => [tab.id, documentMap[tab.id]])),
    uiState: {
      activeTabId:
        validTabs.some((tab) => tab.id === resolvedUiState.activeTabId)
          ? resolvedUiState.activeTabId
          : validTabs[0]?.id ?? null,
      tabOrder:
        resolvedUiState.tabOrder.length > 0
          ? resolvedUiState.tabOrder.filter((id) => validTabs.some((tab) => tab.id === id))
          : validTabs.map((tab) => tab.id)
    },
    restoreErrors
  };
};

export const updateTabRecord = async (tab: HarTabRecord): Promise<void> => {
  const db = await getDatabase();
  await db.put("harTabs", { ...tab, updatedAt: new Date().toISOString() });
};

export const updateUiState = async (state: UIStateRecord): Promise<void> => {
  const db = await getDatabase();
  await db.put("uiState", state, uiStateKey);
};

export const deleteHarTab = async (tabId: string): Promise<void> => {
  const db = await getDatabase();
  const tx = db.transaction(["harTabs", "harDocuments", "uiState"], "readwrite");
  await tx.objectStore("harTabs").delete(tabId);
  await tx.objectStore("harDocuments").delete(tabId);

  const currentUiState = (await tx.objectStore("uiState").get(uiStateKey)) ?? defaultUiState();
  const tabOrder = currentUiState.tabOrder.filter((id) => id !== tabId);
  const activeTabId = currentUiState.activeTabId === tabId ? tabOrder[0] ?? null : currentUiState.activeTabId;
  await tx.objectStore("uiState").put({ activeTabId, tabOrder }, uiStateKey);
  await tx.done;
};
