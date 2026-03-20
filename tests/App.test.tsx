import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { sampleHar } from "./fixtures/sampleHar";

const storageMocks = vi.hoisted(() => ({
  persistImportedHar: vi.fn(async (doc: { tab: { id: string } }) => ({ tabId: doc.tab.id })),
  restoreWorkspace: vi.fn(async () => ({
    tabs: [],
    documents: {},
    uiState: { activeTabId: null, tabOrder: [] },
    restoreErrors: []
  })),
  deleteHarTab: vi.fn(async () => {}),
  updateTabRecord: vi.fn(async () => {}),
  updateUiState: vi.fn(async () => {})
}));

vi.mock("../src/lib/storage", () => ({
  persistImportedHar: storageMocks.persistImportedHar,
  restoreWorkspace: storageMocks.restoreWorkspace,
  deleteHarTab: storageMocks.deleteHarTab,
  updateTabRecord: storageMocks.updateTabRecord,
  updateUiState: storageMocks.updateUiState
}));

describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the import empty state", async () => {
    render(<App />);
    expect(await screen.findByText(/Open a HAR file once/i)).toBeInTheDocument();
  });

  it("imports a HAR and only shows the inspector after selecting a request", async () => {
    render(<App />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    const file = new File([JSON.stringify(sampleHar)], "sample.har", { type: "application/json" });
    await userEvent.upload(input, file);

    await waitFor(() => expect(screen.getAllByText("sample.har").length).toBeGreaterThan(0));
    expect(screen.queryByText(/Overview/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getAllByText("/auth/login")[0]!);
    await userEvent.click(screen.getAllByRole("button", { name: "Request" })[0]!);

    const requestBodyPreview = document.querySelector(".body-preview pre");
    expect(requestBodyPreview).not.toBeNull();
    expect(requestBodyPreview?.textContent ?? "").toContain('"username": "marcos"');
    await userEvent.click(screen.getAllByLabelText(/Close details pane/i)[0]!);
    expect(screen.queryByText(/Overview/i)).not.toBeInTheDocument();
    expect(storageMocks.persistImportedHar).toHaveBeenCalledTimes(1);
  });
});
