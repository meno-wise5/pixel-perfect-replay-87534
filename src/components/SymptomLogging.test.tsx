import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EntryInput } from "@/lib/symptoms";

const { addEntry, saveCheckin, state } = vi.hoisted(() => ({ addEntry: vi.fn(), saveCheckin: vi.fn(), state: { checkins: [] as unknown[] } }));
vi.mock("@/lib/store", () => ({ useApp: () => ({ addEntry, saveCheckin, entries: [], checkins: state.checkins, profile: null, dataLoading: false, dataError: null }) }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({}) }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
import { Track } from "@/routes/_authenticated.track";

afterEach(cleanup);
beforeEach(() => {
  addEntry.mockReset(); saveCheckin.mockReset(); state.checkins = [];
  addEntry.mockImplementation(async (input: EntryInput) => ({ ...input, id: input.symptom, createdAt: new Date().toISOString() }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
function selectStage() { fireEvent.click(screen.getByRole("button", { name: "Exploring Postmenopause" })); }
function save() { fireEvent.click(screen.getByRole("button", { name: "Save Symptoms" })); }

describe("Unified Daily Check-ins saving", () => {
  it("waits for a successful save before acknowledging it", async () => {
    let finish: ((entry: unknown) => void) | undefined;
    addEntry.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    render(<Track />); selectStage();
    fireEvent.click(screen.getByRole("button", { name: "Hot flashes" })); save();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ symptom: "Hot flashes", severity: 5, context: "Exploring postmenopause" }));
    finish?.({ id: "saved", createdAt: new Date().toISOString() });
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });
  it("saves all selected symptoms with the chosen date, notes and 0–10 severity", async () => {
    render(<Track />); selectStage();
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-12" } });
    fireEvent.change(screen.getByLabelText("Notes (optional)"), { target: { value: "Evening notes" } });
    fireEvent.change(screen.getByLabelText("Severity (0–10)"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Hot flashes" }));
    fireEvent.click(screen.getByRole("button", { name: "Night sweats" })); save();
    await waitFor(() => expect(addEntry).toHaveBeenCalledTimes(2));
    expect(addEntry.mock.calls.map((call) => call[0])).toEqual([
      { date: "2026-01-12", symptom: "Hot flashes", severity: 10, context: "Exploring postmenopause", notes: "Evening notes" },
      { date: "2026-01-12", symptom: "Night sweats", severity: 10, context: "Exploring postmenopause", notes: "Evening notes" },
    ]);
  });
  it("accepts severity zero", async () => {
    render(<Track />); selectStage(); fireEvent.click(screen.getByRole("button", { name: "Fatigue" }));
    fireEvent.change(screen.getByLabelText("Severity (0–10)"), { target: { value: "0" } }); save();
    await waitFor(() => expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ severity: 0 })));
  });
  it("rejects severity above ten", () => {
    render(<Track />); selectStage(); fireEvent.click(screen.getByRole("button", { name: "Fatigue" }));
    fireEvent.change(screen.getByLabelText("Severity (0–10)"), { target: { value: "11" } }); save();
    expect(addEntry).not.toHaveBeenCalled();
  });
  it("retries only unsaved symptoms after a partial failure", async () => {
    addEntry.mockResolvedValueOnce({ id: "saved-first" }).mockRejectedValueOnce(new Error("Save unavailable"));
    render(<Track />); selectStage();
    fireEvent.click(screen.getByRole("button", { name: "Hot flashes" }));
    fireEvent.click(screen.getByRole("button", { name: "Night sweats" })); save();
    await screen.findByRole("alert"); save();
    await waitFor(() => expect(addEntry).toHaveBeenCalledTimes(3));
    expect(addEntry.mock.calls.map((call) => call[0].symptom)).toEqual(["Hot flashes", "Night sweats", "Night sweats"]);
  });
  it("saves wellness responses independently with the same date and 1–5 values", async () => {
    render(<Track />);
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-13" } });
    fireEvent.click(screen.getByRole("button", { name: "Calm" }));
    fireEvent.click(screen.getByRole("button", { name: "Sleep quality 5 out of 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Energy level 1 out of 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Save check-in" }));
    await waitFor(() => expect(saveCheckin).toHaveBeenCalledWith({ date: "2026-01-13", mood: "Calm", sleepQuality: 5, energyLevel: 1 }));
    expect(addEntry).not.toHaveBeenCalled();
  });
  it("loads a previously saved check-in when its date is selected", async () => {
    state.checkins = [{ id: "existing", date: "2026-01-13", mood: "Okay", sleepQuality: 2, energyLevel: 4, notes: "Saved note" }];
    render(<Track />);
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-13" } });
    fireEvent.click(screen.getByRole("button", { name: "Update check-in" }));
    await waitFor(() => expect(saveCheckin).toHaveBeenCalledWith({ date: "2026-01-13", mood: "Okay", sleepQuality: 2, energyLevel: 4, notes: "Saved note" }));
  });
});
