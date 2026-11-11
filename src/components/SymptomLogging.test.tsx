import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EntryInput } from "@/lib/symptoms";

const { addEntry } = vi.hoisted(() => ({ addEntry: vi.fn() }));
vi.mock("@/lib/store", () => ({ useApp: () => ({ addEntry }) }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({}) }),
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

import { Track } from "@/routes/_authenticated.track";

afterEach(cleanup);
beforeEach(() => {
  addEntry.mockReset();
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

function submitSymptom() {
  fireEvent.click(screen.getByRole("button", { name: "Hot flashes" }));
  fireEvent.click(screen.getByRole("button", { name: "Not sure" }));
  fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
}

describe("Symptom save acknowledgement", () => {
  it("waits for the saved entry before celebrating", async () => {
    let finish: ((entry: unknown) => void) | undefined;
    addEntry.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    render(<Track />);
    submitSymptom();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ symptom: "Hot flashes", severity: 5, context: "Not sure" }));
    const input = addEntry.mock.calls[0]?.[0] as EntryInput;
    finish?.({ ...input, id: "saved-entry", createdAt: new Date().toISOString() });
    expect(await screen.findByRole("status")).toBeInTheDocument();
    expect(addEntry).toHaveBeenCalledTimes(1);
  });

  it("keeps failed entries in the form without celebrating", async () => {
    addEntry.mockRejectedValue(new Error("Save unavailable"));
    render(<Track />);
    submitSymptom();
    expect(await screen.findByRole("alert")).toHaveTextContent("Save unavailable");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Save$/ })).toBeEnabled();
  });

  it("opens a fresh form without saving again when adding another symptom", async () => {
    addEntry.mockImplementation(async (input: EntryInput) => ({ ...input, id: "saved-entry", createdAt: new Date().toISOString() }));
    render(<Track />);
    submitSymptom();
    await screen.findByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "Add another symptom" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Save$/ })).toBeInTheDocument());
    expect(addEntry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});