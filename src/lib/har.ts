import { z } from "zod";
import {
  defaultFilters,
  defaultSort,
  type HarDocumentRecord,
  type HarEntryRecord,
  type HarMeta,
  type HarSummary,
  type HarTabRecord,
  type ImportedHarDocument,
  type EntryFilters,
  type SortState,
  type StatusClass
} from "../types";

const nameValueSchema = z.object({
  name: z.string().catch(""),
  value: z.string().catch("")
});

const harSchema = z.object({
  log: z.object({
    version: z.string().catch("1.2"),
    creator: z
      .object({
        name: z.string().optional(),
        version: z.string().optional()
      })
      .optional(),
    browser: z
      .object({
        name: z.string().optional(),
        version: z.string().optional()
      })
      .optional(),
    pages: z
      .array(
        z.object({
          id: z.string().optional(),
          title: z.string().optional(),
          startedDateTime: z.string().optional()
        })
      )
      .optional(),
    entries: z.array(
      z.object({
        startedDateTime: z.string(),
        time: z.number().catch(0),
        serverIPAddress: z.string().optional(),
        connection: z.string().optional(),
        pageref: z.string().optional(),
        timings: z
          .object({
            blocked: z.number().optional(),
            dns: z.number().optional(),
            connect: z.number().optional(),
            send: z.number().optional(),
            wait: z.number().optional(),
            receive: z.number().optional(),
            ssl: z.number().optional()
          })
          .catch({}),
        request: z.object({
          method: z.string().catch("GET"),
          url: z.string().catch(""),
          headers: z.array(nameValueSchema).catch([]),
          cookies: z.array(nameValueSchema).catch([]),
          queryString: z.array(nameValueSchema).catch([]),
          postData: z
            .object({
              mimeType: z.string().optional(),
              text: z.string().optional()
            })
            .optional()
        }),
        response: z.object({
          status: z.number().catch(0),
          statusText: z.string().catch(""),
          headers: z.array(nameValueSchema).catch([]),
          cookies: z.array(nameValueSchema).catch([]),
          content: z
            .object({
              mimeType: z.string().optional(),
              text: z.string().optional(),
              encoding: z.string().optional(),
              size: z.number().optional()
            })
            .catch({}),
          bodySize: z.number().optional(),
          headersSize: z.number().optional(),
          redirectURL: z.string().optional()
        }),
        cache: z.unknown().optional()
      })
    )
  })
});

const textPreviewLimit = 10_000;

export class HarImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HarImportError";
  }
}

const hashString = (value: string): string => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }

  return Math.abs(hash >>> 0).toString(36);
};

const inferResourceType = (mimeType: string, url: string): string => {
  const normalized = mimeType.toLowerCase();
  if (normalized.includes("javascript") || normalized.includes("ecmascript")) {
    return "script";
  }
  if (normalized.includes("css")) {
    return "stylesheet";
  }
  if (normalized.includes("html")) {
    return "document";
  }
  if (normalized.startsWith("image/")) {
    return "image";
  }
  if (normalized.includes("json")) {
    return "xhr";
  }
  if (normalized.startsWith("font/")) {
    return "font";
  }
  if (/\.(js|mjs|cjs)(\?|$)/.test(url)) {
    return "script";
  }
  if (/\.(css)(\?|$)/.test(url)) {
    return "stylesheet";
  }
  if (/\.(png|jpg|jpeg|gif|svg|webp|ico)(\?|$)/.test(url)) {
    return "image";
  }
  return "other";
};

const safeTextPreview = (text?: string): string | undefined => {
  if (!text) {
    return undefined;
  }

  if (text.length <= textPreviewLimit) {
    return text;
  }

  return text.slice(0, textPreviewLimit);
};

const buildSearchText = (entry: Omit<HarEntryRecord, "searchText">): string => {
  return [
    entry.url,
    entry.hostname,
    entry.path,
    entry.method,
    entry.statusText,
    ...entry.requestHeaders.flatMap(({ name, value }) => [name, value]),
    ...entry.responseHeaders.flatMap(({ name, value }) => [name, value]),
    ...entry.queryString.flatMap(({ name, value }) => [name, value]),
    ...entry.requestCookies.flatMap(({ name, value }) => [name, value]),
    ...entry.responseCookies.flatMap(({ name, value }) => [name, value])
  ]
    .join(" ")
    .toLowerCase();
};

const normalizeEntry = (rawEntry: z.infer<typeof harSchema>["log"]["entries"][number], fileName: string, index: number): HarEntryRecord => {
  let url: URL;
  try {
    url = new URL(rawEntry.request.url || "https://invalid.local");
  } catch {
    url = new URL("https://invalid.local");
  }
  const mimeType = rawEntry.response.content.mimeType ?? "";
  const transferSize = [rawEntry.response.bodySize, rawEntry.response.headersSize]
    .filter((value): value is number => typeof value === "number" && value >= 0)
    .reduce((total, value) => total + value, 0);

  const entryBase = {
    id: hashString(
      [
        fileName,
        index,
        rawEntry.startedDateTime,
        rawEntry.request.method,
        rawEntry.request.url,
        rawEntry.response.status
      ].join("|")
    ),
    startedDateTime: rawEntry.startedDateTime,
    method: rawEntry.request.method,
    url: rawEntry.request.url,
    hostname: url.hostname,
    path: `${url.pathname}${url.search}`,
    queryString: rawEntry.request.queryString,
    status: rawEntry.response.status,
    statusText: rawEntry.response.statusText,
    mimeType,
    resourceType: inferResourceType(mimeType, rawEntry.request.url),
    durationMs: rawEntry.time,
    requestHeaders: rawEntry.request.headers,
    responseHeaders: rawEntry.response.headers,
    requestCookies: rawEntry.request.cookies,
    responseCookies: rawEntry.response.cookies,
    requestBody: rawEntry.request.postData
      ? {
          mimeType: rawEntry.request.postData.mimeType,
          text: safeTextPreview(rawEntry.request.postData.text),
          size: rawEntry.request.postData.text?.length
        }
      : undefined,
    responseBody: {
      mimeType,
      text:
        rawEntry.response.content.encoding && rawEntry.response.content.text
          ? undefined
          : safeTextPreview(rawEntry.response.content.text),
      encoding: rawEntry.response.content.encoding,
      size:
        rawEntry.response.content.size ??
        (typeof rawEntry.response.bodySize === "number" ? rawEntry.response.bodySize : undefined)
    },
    serverIPAddress: rawEntry.serverIPAddress,
    connection: rawEntry.connection,
    timings: rawEntry.timings,
    transferSize: transferSize > 0 ? transferSize : undefined,
    pageRef: rawEntry.pageref,
    raw: rawEntry
  };

  return {
    ...entryBase,
    searchText: buildSearchText(entryBase)
  };
};

export const summarizeEntries = (entries: HarEntryRecord[]): HarSummary => {
  const slowestEntryIds = [...entries]
    .sort((left, right) => right.durationMs - left.durationMs)
    .slice(0, 5)
    .map((entry) => entry.id);

  return {
    totalRequests: entries.length,
    failedRequests: entries.filter((entry) => entry.status >= 400).length,
    totalTransferredBytes: entries.reduce((total, entry) => total + (entry.transferSize ?? 0), 0),
    totalDurationMs: entries.reduce((total, entry) => total + entry.durationMs, 0),
    slowestEntryIds
  };
};

const buildMeta = (parsed: z.infer<typeof harSchema>): HarMeta => ({
  version: parsed.log.version,
  creator: parsed.log.creator,
  browser: parsed.log.browser,
  pages: parsed.log.pages
});

export const parseHarText = (text: string, fileName: string): ImportedHarDocument => {
  let rawJson: unknown;

  try {
    rawJson = JSON.parse(text);
  } catch {
    throw new HarImportError(`"${fileName}" is not valid JSON.`);
  }

  const result = harSchema.safeParse(rawJson);
  if (!result.success) {
    throw new HarImportError(`"${fileName}" is not a valid HAR file. Expected log.entries.`);
  }

  const parsed = result.data;
  const entries = parsed.log.entries.map((entry, index) => normalizeEntry(entry, fileName, index));
  const now = new Date().toISOString();
  const tabId = crypto.randomUUID();
  const summary = summarizeEntries(entries);

  const tab: HarTabRecord = {
    id: tabId,
    title: fileName,
    sourceFileName: fileName,
    createdAt: now,
    updatedAt: now,
    entryCount: entries.length,
    selectedEntryId: null,
    inspectorSection: "overview",
    activeFilters: defaultFilters(),
    searchQuery: "",
    sort: defaultSort(),
    summary
  };

  const document: HarDocumentRecord = {
    tabId,
    harMeta: buildMeta(parsed),
    entries
  };

  return { tab, document };
};

export const matchesFilters = (entry: HarEntryRecord, filters: EntryFilters): boolean => {
  if (filters.methods.length > 0 && !filters.methods.includes(entry.method)) {
    return false;
  }

  if (
    filters.statusClasses.length > 0 &&
    !filters.statusClasses.includes(`${Math.floor(entry.status / 100)}xx` as StatusClass)
  ) {
    return false;
  }

  if (filters.resourceTypes.length > 0 && !filters.resourceTypes.includes(entry.resourceType)) {
    return false;
  }

  if (filters.minDurationMs !== null && entry.durationMs < filters.minDurationMs) {
    return false;
  }

  if (filters.maxDurationMs !== null && entry.durationMs > filters.maxDurationMs) {
    return false;
  }

  return true;
};

export const searchEntries = (
  entries: HarEntryRecord[],
  query: string,
  filters: EntryFilters,
  sort: SortState
): HarEntryRecord[] => {
  const normalizedQuery = query.trim().toLowerCase();

  return entries
    .filter((entry) => {
      if (!matchesFilters(entry, filters)) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return entry.searchText.includes(normalizedQuery);
    })
    .sort((left, right) => {
      let comparison = 0;
      switch (sort.field) {
        case "durationMs":
          comparison = left.durationMs - right.durationMs;
          break;
        case "status":
          comparison = left.status - right.status;
          break;
        case "url":
          comparison = left.url.localeCompare(right.url);
          break;
        case "startedDateTime":
        default:
          comparison = new Date(left.startedDateTime).valueOf() - new Date(right.startedDateTime).valueOf();
          break;
      }

      return sort.direction === "asc" ? comparison : -comparison;
    });
};
