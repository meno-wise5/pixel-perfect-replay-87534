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
    render(<PeriodTracker entries={[]} onSave={onSave} onDelete={vi.fn()} />);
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
    render(<PeriodTracker entries={[record]} onSave={onSave} onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    fireEvent.click(screen.getByRole("button", { name: "Update record" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ date: record.date, flow: "Light", notes: "Existing note" })));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete record" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith("saved-id"));
  });
  it("keeps unsuccessful saves editable", async () => {
    render(<PeriodTracker entries={[]} onSave={vi.fn().mockRejectedValue(new Error("Save unavailable"))} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Save unavailable");
    expect(screen.getByRole("button", { name: "Save record" })).toBeEnabled();
  });
});