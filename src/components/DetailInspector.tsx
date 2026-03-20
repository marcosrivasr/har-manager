import { useState } from "react";
import type { HarEntryRecord, InspectorSection } from "../types";
import { formatBytes, formatDateTime, formatDuration } from "../lib/format";

type DetailInspectorProps = {
  entry: HarEntryRecord | null;
  section: InspectorSection;
  onSectionChange: (section: InspectorSection) => void;
  onClose: () => void;
};

const sections: Array<{ key: InspectorSection; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "request", label: "Request" },
  { key: "response", label: "Response" },
  { key: "headers", label: "Headers" },
  { key: "cookies", label: "Cookies" },
  { key: "timings", label: "Timings" },
  { key: "raw", label: "Raw" }
];

const KeyValueTable = ({ rows }: { rows: Array<{ label: string; value: string }> }) => (
  <dl className="detail-grid">
    {rows.map((row) => (
      <div key={row.label}>
        <dt>{row.label}</dt>
        <dd>{row.value}</dd>
      </div>
    ))}
  </dl>
);

const formatBodyText = (text: string, mimeType?: string): string => {
  const normalizedMimeType = mimeType?.toLowerCase() ?? "";
  const shouldTryJson =
    normalizedMimeType.includes("json") ||
    normalizedMimeType.includes("+json") ||
    text.trim().startsWith("{") ||
    text.trim().startsWith("[");

  if (shouldTryJson) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  }

  return text;
};

const BodyPreview = ({
  body,
  unavailable
}: {
  body?: { text?: string; mimeType?: string; encoding?: string; size?: number };
  unavailable: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  if (!body?.text) {
    return <div className="empty-subpanel">{body?.encoding ? `Encoded body (${body.encoding}) cannot be previewed.` : unavailable}</div>;
  }

  const formattedText = formatBodyText(body.text, body.mimeType);
  const isTruncated = formattedText.length >= 10_000;
  return (
    <div className="body-preview">
      <p className="body-meta">
        {body.mimeType ?? "unknown"} • {formatBytes(body.size)}
      </p>
      <pre>{expanded || !isTruncated ? formattedText : `${formattedText.slice(0, 5000)}\n\n…truncated preview`}</pre>
      {isTruncated ? (
        <button type="button" className="secondary-button" onClick={() => setExpanded((current) => !current)}>
          {expanded ? "Collapse" : "Expand"} preview
        </button>
      ) : null}
    </div>
  );
};

export const DetailInspector = ({ entry, section, onSectionChange, onClose }: DetailInspectorProps) => {
  if (!entry) {
    return <section className="detail-panel empty-subpanel">Select a request to inspect it.</section>;
  }

  const requestUrl = new URL(entry.url);
  let content: JSX.Element;

  switch (section) {
    case "overview":
      content = (
        <KeyValueTable
          rows={[
            { label: "URL", value: entry.url },
            { label: "Method", value: entry.method },
            { label: "Status", value: `${entry.status} ${entry.statusText}`.trim() },
            { label: "Mime type", value: entry.mimeType || "n/a" },
            { label: "Resource type", value: entry.resourceType },
            { label: "Duration", value: formatDuration(entry.durationMs) },
            { label: "Transferred", value: formatBytes(entry.transferSize) },
            { label: "Started", value: formatDateTime(entry.startedDateTime) },
            { label: "Remote IP", value: entry.serverIPAddress ?? "n/a" }
          ]}
        />
      );
      break;
    case "request":
      content = (
        <>
          <KeyValueTable
            rows={[
              { label: "Full URL", value: entry.url },
              { label: "Path", value: requestUrl.pathname },
              { label: "Query count", value: `${entry.queryString.length}` }
            ]}
          />
          <h3>Query Parameters</h3>
          {entry.queryString.length > 0 ? (
            <dl className="detail-grid">
              {entry.queryString.map((item) => (
                <div key={`${item.name}-${item.value}`}>
                  <dt>{item.name}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="empty-subpanel">No query parameters recorded.</div>
          )}
          <h3>Request Body</h3>
          <BodyPreview body={entry.requestBody} unavailable="No request body recorded." />
        </>
      );
      break;
    case "response":
      content = (
        <>
          <KeyValueTable
            rows={[
              { label: "Status", value: `${entry.status} ${entry.statusText}`.trim() },
              { label: "Mime type", value: entry.responseBody?.mimeType ?? entry.mimeType ?? "n/a" },
              { label: "Body size", value: formatBytes(entry.responseBody?.size) }
            ]}
          />
          <h3>Response Body</h3>
          <BodyPreview body={entry.responseBody} unavailable="No response body available." />
        </>
      );
      break;
    case "headers":
      content = (
        <div className="stack">
          <div>
            <h3>Request Headers</h3>
            <dl className="detail-grid">
              {entry.requestHeaders.map((header) => (
                <div key={`request-${header.name}-${header.value}`}>
                  <dt>{header.name}</dt>
                  <dd>{header.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3>Response Headers</h3>
            <dl className="detail-grid">
              {entry.responseHeaders.map((header) => (
                <div key={`response-${header.name}-${header.value}`}>
                  <dt>{header.name}</dt>
                  <dd>{header.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      );
      break;
    case "cookies":
      content = (
        <div className="stack">
          <div>
            <h3>Request Cookies</h3>
            {entry.requestCookies.length > 0 ? (
              <dl className="detail-grid">
                {entry.requestCookies.map((cookie) => (
                  <div key={`request-cookie-${cookie.name}-${cookie.value}`}>
                    <dt>{cookie.name}</dt>
                    <dd>{cookie.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="empty-subpanel">No request cookies recorded.</div>
            )}
          </div>
          <div>
            <h3>Response Cookies</h3>
            {entry.responseCookies.length > 0 ? (
              <dl className="detail-grid">
                {entry.responseCookies.map((cookie) => (
                  <div key={`response-cookie-${cookie.name}-${cookie.value}`}>
                    <dt>{cookie.name}</dt>
                    <dd>{cookie.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="empty-subpanel">No response cookies recorded.</div>
            )}
          </div>
        </div>
      );
      break;
    case "timings":
      content = (
        <KeyValueTable
          rows={[
            { label: "Blocked", value: formatDuration(entry.timings.blocked) },
            { label: "DNS", value: formatDuration(entry.timings.dns) },
            { label: "Connect", value: formatDuration(entry.timings.connect) },
            { label: "SSL", value: formatDuration(entry.timings.ssl) },
            { label: "Send", value: formatDuration(entry.timings.send) },
            { label: "Wait", value: formatDuration(entry.timings.wait) },
            { label: "Receive", value: formatDuration(entry.timings.receive) }
          ]}
        />
      );
      break;
    case "raw":
    default:
      content = <pre className="raw-block">{JSON.stringify(entry.raw, null, 2)}</pre>;
      break;
  }

  return (
    <section className="detail-panel">
      <div className="inspector-header">
        <div className="inspector-tabs">
          {sections.map((item) => (
            <button
              key={item.key}
              type="button"
              className={item.key === section ? "is-active" : ""}
              onClick={() => onSectionChange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button type="button" className="inspector-close" aria-label="Close details pane" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="inspector-content">{content}</div>
    </section>
  );
};
