import type { HarTabRecord } from "../types";

type TabBarProps = {
  tabs: HarTabRecord[];
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onImportClick: () => void;
};

export const TabBar = ({ tabs, activeTabId, onSelectTab, onCloseTab, onImportClick }: TabBarProps) => {
  return (
    <div className="tab-bar">
      <div className="tab-track">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-chip ${tab.id === activeTabId ? "is-active" : ""}`}
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                onSelectTab(tab.id);
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div>
              <strong>{tab.title}</strong>
              <span>{tab.entryCount} requests</span>
            </div>
            <button
              type="button"
              className="tab-close"
              aria-label={`Close ${tab.title}`}
              onClick={(event) => {
                event.stopPropagation();
                onCloseTab(tab.id);
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="secondary-button" onClick={onImportClick}>
        Import HAR
      </button>
    </div>
  );
};
