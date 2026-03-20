export type StatusClass = "2xx" | "3xx" | "4xx" | "5xx";

export type EntryFilters = {
  methods: string[];
  statusClasses: StatusClass[];
  resourceTypes: string[];
  minDurationMs: number | null;
  maxDurationMs: number | null;
};

export type SortField = "startedDateTime" | "durationMs" | "status" | "url";

export type SortDirection = "asc" | "desc";

export type SortState = {
  field: SortField;
  direction: SortDirection;
};

export type HarSummary = {
  totalRequests: number;
  failedRequests: number;
  totalTransferredBytes: number;
  totalDurationMs: number;
  slowestEntryIds: string[];
};

export type HarMeta = {
  version: string;
  creator?: { name?: string; version?: string };
  browser?: { name?: string; version?: string };
  pages?: Array<{ id?: string; title?: string; startedDateTime?: string }>;
};

export type NameValue = {
  name: string;
  value: string;
};

export type HarEntryRecord = {
  id: string;
  startedDateTime: string;
  method: string;
  url: string;
  hostname: string;
  path: string;
  queryString: NameValue[];
  status: number;
  statusText: string;
  mimeType: string;
  resourceType: string;
  durationMs: number;
  requestHeaders: NameValue[];
  responseHeaders: NameValue[];
  requestCookies: NameValue[];
  responseCookies: NameValue[];
  requestBody?: { mimeType?: string; text?: string; size?: number };
  responseBody?: { mimeType?: string; text?: string; encoding?: string; size?: number };
  serverIPAddress?: string;
  connection?: string;
  timings: {
    blocked?: number;
    dns?: number;
    connect?: number;
    send?: number;
    wait?: number;
    receive?: number;
    ssl?: number;
  };
  transferSize?: number;
  pageRef?: string;
  raw: unknown;
  searchText: string;
};

export type HarTabRecord = {
  id: string;
  title: string;
  sourceFileName: string;
  createdAt: string;
  updatedAt: string;
  entryCount: number;
  selectedEntryId: string | null;
  inspectorSection: InspectorSection;
  activeFilters: EntryFilters;
  searchQuery: string;
  sort: SortState;
  summary: HarSummary;
};

export type HarDocumentRecord = {
  tabId: string;
  harMeta: HarMeta;
  entries: HarEntryRecord[];
};

export type UIStateRecord = {
  activeTabId: string | null;
  tabOrder: string[];
};

export type ImportedHarDocument = {
  tab: HarTabRecord;
  document: HarDocumentRecord;
};

export type RestoredWorkspace = {
  tabs: HarTabRecord[];
  documents: Record<string, HarDocumentRecord>;
  uiState: UIStateRecord;
  restoreErrors: string[];
};

export type InspectorSection =
  | "overview"
  | "request"
  | "response"
  | "headers"
  | "cookies"
  | "timings"
  | "raw";

export type ImportStage = "idle" | "reading" | "parsing" | "indexing" | "persisting";

export const defaultFilters = (): EntryFilters => ({
  methods: [],
  statusClasses: [],
  resourceTypes: [],
  minDurationMs: null,
  maxDurationMs: null
});

export const defaultSort = (): SortState => ({
  field: "startedDateTime",
  direction: "asc"
});
