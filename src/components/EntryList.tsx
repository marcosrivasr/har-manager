import type { ChangeEvent } from "react";
import type { EntryFilters, HarEntryRecord, SortState } from "../types";
import { formatBytes, formatDuration, formatDateTime } from "../lib/format";

type EntryListProps = {
  entries: HarEntryRecord[];
  selectedEntryId: string | null;
  searchQuery: string;
  filters: EntryFilters;
  sort: SortState;
  methodOptions: string[];
  resourceOptions: string[];
  onSearchChange: (value: string) => void;
  onFiltersChange: (filters: Partial<EntryFilters>) => void;
  onSortChange: (field: SortState["field"]) => void;
  onSelectEntry: (entryId: string) => void;
};

const optionsFromSelect = (event: ChangeEvent<HTMLSelectElement>) =>
  Array.from(event.target.selectedOptions).map((option) => option.value);

export const EntryList = ({
  entries,
  selectedEntryId,
  searchQuery,
  filters,
  sort,
  methodOptions,
  resourceOptions,
  onSearchChange,
  onFiltersChange,
  onSortChange,
  onSelectEntry
}: EntryListProps) => {
  return (
    <section className="entry-panel">
      <div className="toolbar">
        <input
          className="search-input"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search URL, method, status, headers, params"
        />
        <div className="filter-grid">
          <label>
            Method
            <select
              multiple
              value={filters.methods}
              onChange={(event) => onFiltersChange({ methods: optionsFromSelect(event) })}
            >
              {methodOptions.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              multiple
              value={filters.statusClasses}
              onChange={(event) =>
                onFiltersChange({
                  statusClasses: optionsFromSelect(event) as EntryFilters["statusClasses"]
                })
              }
            >
              {["2xx", "3xx", "4xx", "5xx"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select
              multiple
              value={filters.resourceTypes}
              onChange={(event) => onFiltersChange({ resourceTypes: optionsFromSelect(event) })}
            >
              {resourceOptions.map((resource) => (
                <option key={resource} value={resource}>
                  {resource}
                </option>
              ))}
            </select>
          </label>
          <label>
            Min ms
            <input
              type="number"
              min="0"
              value={filters.minDurationMs ?? ""}
              onChange={(event) =>
                onFiltersChange({
                  minDurationMs: event.target.value ? Number(event.target.value) : null
                })
              }
            />
          </label>
          <label>
            Max ms
            <input
              type="number"
              min="0"
              value={filters.maxDurationMs ?? ""}
              onChange={(event) =>
                onFiltersChange({
                  maxDurationMs: event.target.value ? Number(event.target.value) : null
                })
              }
            />
          </label>
        </div>
      </div>
      <div className="table-wrap">
        <table className="entry-table">
          <thead>
            <tr>
              <th>
                <button type="button" onClick={() => onSortChange("startedDateTime")}>
                  Started {sort.field === "startedDateTime" ? `(${sort.direction})` : ""}
                </button>
              </th>
              <th>Method</th>
              <th>
                <button type="button" onClick={() => onSortChange("status")}>
                  Status {sort.field === "status" ? `(${sort.direction})` : ""}
                </button>
              </th>
              <th>Host</th>
              <th>
                <button type="button" onClick={() => onSortChange("url")}>
                  Path {sort.field === "url" ? `(${sort.direction})` : ""}
                </button>
              </th>
              <th>Type</th>
              <th>
                <button type="button" onClick={() => onSortChange("durationMs")}>
                  Duration {sort.field === "durationMs" ? `(${sort.direction})` : ""}
                </button>
              </th>
              <th>Size</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.id}
                className={entry.id === selectedEntryId ? "is-selected" : ""}
                onClick={() => onSelectEntry(entry.id)}
              >
                <td>{formatDateTime(entry.startedDateTime)}</td>
                <td>{entry.method}</td>
                <td>{entry.status}</td>
                <td>{entry.hostname}</td>
                <td className="truncate">{entry.path}</td>
                <td>{entry.resourceType}</td>
                <td>{formatDuration(entry.durationMs)}</td>
                <td>{formatBytes(entry.transferSize)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 ? <div className="empty-subpanel">No requests match the current search and filters.</div> : null}
      </div>
    </section>
  );
};
