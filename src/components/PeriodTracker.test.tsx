import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PeriodTracker } from "./PeriodTracker";
import { toLocalDateKey } from "@/lib/symptoms";
import type { PeriodEntry } from "@/lib/period";

afterEach(cleanup);
beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
describe("daily period records", () => {
  it("saves chosen flow, pain, symptoms and notes for the selected date", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<PeriodTracker entries={[]} onSave={onSave} onSaveMany={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Heavy" }));
    fireEvent.click(screen.getByRole("button", { name: "Severe" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Bloating" }));
    fireEvent.change(screen.getByLabelText("Daily Notes"), { target: { value: "Tired after lunch" } });
    fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ date: toLocalDateKey(new Date()), flow: "Heavy", pain: "Severe", symptoms: ["Bloating"], notes: "Tired after lunch", periodStart: false }));
  });
  it("updates a saved date without creating a separate entry, and confirms deletion", async () => {
    const record: PeriodEntry = { id: "saved-id", date: toLocalDateKey(new Date()), flow: "Medium", pain: "Mild", symptoms: ["Headache"], notes: "Existing note", periodStart: false };
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);
    render(<PeriodTracker entries={[record]} onSave={onSave} onSaveMany={vi.fn()} onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    fireEvent.click(screen.getByRole("button", { name: "Update record" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ date: record.date, flow: "Light", notes: "Existing note" })));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete record" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith("saved-id"));
  });
  it("keeps unsuccessful saves editable", async () => {
    render(<PeriodTracker entries={[]} onSave={vi.fn().mockRejectedValue(new Error("Save unavailable"))} onSaveMany={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Save unavailable");
    expect(screen.getByRole("button", { name: "Save record" })).toBeEnabled();
  });
});

describe("whole-period range picking", () => {
  it("saves every day from start to last date, marking the first day as the period start", async () => {
    const onSaveMany = vi.fn().mockResolvedValue(undefined);
    render(<PeriodTracker entries={[]} onSave={vi.fn()} onSaveMany={onSaveMany} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Whole period" }));
    fireEvent.change(screen.getByLabelText("First day of period"), { target: { value: "2026-10-01" } });
    fireEvent.change(screen.getByLabelText("Last day of period"), { target: { value: "2026-10-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Save period" }));
    await waitFor(() => expect(onSaveMany).toHaveBeenCalledWith([
      { date: "2026-10-01", flow: "Medium", pain: "None", symptoms: [], notes: "", periodStart: true },
      { date: "2026-10-02", flow: "Medium", pain: "None", symptoms: [], notes: "", periodStart: false },
      { date: "2026-10-03", flow: "Medium", pain: "None", symptoms: [], notes: "", periodStart: false },
    ]));
  });
  it("refuses a range that overlaps a saved flow day", async () => {
    const record: PeriodEntry = { id: "saved-id", date: "2026-10-02", flow: "Medium", pain: "None", symptoms: [], notes: "", periodStart: false };
    const onSaveMany = vi.fn().mockResolvedValue(undefined);
    render(<PeriodTracker entries={[record]} onSave={vi.fn()} onSaveMany={onSaveMany} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Whole period" }));
    fireEvent.change(screen.getByLabelText("First day of period"), { target: { value: "2026-10-01" } });
    fireEvent.change(screen.getByLabelText("Last day of period"), { target: { value: "2026-10-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Save period" }));
    expect(await screen.findByRole("status")).toHaveTextContent("already have flow recorded");
    expect(onSaveMany).not.toHaveBeenCalled();
  });
  it("deletes the whole period from any of its days after confirmation", async () => {
    const days = ["2026-10-01", "2026-10-02", "2026-10-03"].map((date, index) => ({ id: `id-${index}`, date, flow: "Medium" as const, pain: "None" as const, symptoms: [], notes: "", periodStart: index === 0 }));
    const onDelete = vi.fn().mockResolvedValue(undefined);
    render(<PeriodTracker entries={days} onSave={vi.fn()} onSaveMany={vi.fn()} onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: /October 2, 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete whole period" }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete 3 days" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(3));
    expect(onDelete.mock.calls.map(([id]) => id)).toEqual(["id-0", "id-1", "id-2"]);
  });
});