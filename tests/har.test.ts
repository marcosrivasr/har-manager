import { describe, expect, it } from "vitest";
import { parseHarText, searchEntries, summarizeEntries } from "../src/lib/har";
import { defaultFilters, defaultSort } from "../src/types";
import { sampleHar } from "./fixtures/sampleHar";

describe("HAR parsing", () => {
  it("parses a valid HAR export", () => {
    const imported = parseHarText(JSON.stringify(sampleHar), "sample.har");
    expect(imported.tab.entryCount).toBe(2);
    expect(imported.tab.selectedEntryId).toBeNull();
    expect(imported.document.entries[0]?.hostname).toBe("example.com");
  });

  it("rejects invalid HAR payloads", () => {
    expect(() => parseHarText(JSON.stringify({ foo: "bar" }), "broken.har")).toThrow(
      'Expected log.entries'
    );
  });

  it("creates deterministic entry ids for the same input", () => {
    const first = parseHarText(JSON.stringify(sampleHar), "sample.har");
    const second = parseHarText(JSON.stringify(sampleHar), "sample.har");
    expect(first.document.entries.map((entry) => entry.id)).toEqual(
      second.document.entries.map((entry) => entry.id)
    );
  });
});

describe("HAR search and summaries", () => {
  const imported = parseHarText(JSON.stringify(sampleHar), "sample.har");
  const entries = imported.document.entries;

  it("computes summary metrics", () => {
    const summary = summarizeEntries(entries);
    expect(summary.totalRequests).toBe(2);
    expect(summary.failedRequests).toBe(1);
    expect(summary.totalTransferredBytes).toBe(112);
  });

  it("matches search query against headers and urls", () => {
    const results = searchEntries(entries, "unauthorized", defaultFilters(), defaultSort());
    expect(results).toHaveLength(1);
    expect(results[0]?.status).toBe(401);
  });

  it("combines filters with search", () => {
    const results = searchEntries(
      entries,
      "example.com",
      { ...defaultFilters(), methods: ["POST"] },
      defaultSort()
    );
    expect(results).toHaveLength(1);
    expect(results[0]?.method).toBe("POST");
  });
});
