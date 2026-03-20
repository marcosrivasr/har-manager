import type { HarSummary } from "../types";
import { formatBytes, formatDuration } from "../lib/format";

type SummaryStripProps = {
  summary: HarSummary;
};

export const SummaryStrip = ({ summary }: SummaryStripProps) => {
  const cards = [
    { label: "Requests", value: summary.totalRequests.toString() },
    { label: "Failures", value: summary.failedRequests.toString() },
    { label: "Transferred", value: formatBytes(summary.totalTransferredBytes) },
    { label: "Total duration", value: formatDuration(summary.totalDurationMs) }
  ];

  return (
    <div className="summary-strip">
      {cards.map((card) => (
        <div key={card.label} className="summary-card">
          <span>{card.label}</span>
          <strong>{card.value}</strong>
        </div>
      ))}
    </div>
  );
};
