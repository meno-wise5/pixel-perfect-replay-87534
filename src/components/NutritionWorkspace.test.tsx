import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { EMPTY_TRACKER, NutritionTracker } from "./NutritionTracker";
vi.mock("./AppShell", () => ({ PageHeader: () => null }));
afterEach(cleanup);
function Tracker() { const [data, setData] = useState(EMPTY_TRACKER); return <NutritionTracker data={data} onChange={setData} meals={5} />; }
describe("temporary nutrition tracker", () => {
  it("adds, edits and deletes a real manual meal", () => {
    render(<Tracker />);
    fireEvent.change(screen.getByLabelText("Food name"), { target: { value: "Vegetable poha" } });
    fireEvent.change(screen.getByLabelText("Portion eaten"), { target: { value: "1 katori" } });
    fireEvent.click(screen.getByRole("button", { name: "Add meal" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Vegetable poha" }));
    fireEvent.change(screen.getByLabelText("Portion eaten"), { target: { value: "2 katoris" } });
    fireEvent.click(screen.getByRole("button", { name: "Update meal" }));
    expect(screen.getByText(/2 katoris/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Vegetable poha" }));
    expect(screen.queryByRole("button", { name: "Edit Vegetable poha" })).not.toBeInTheDocument();
  });
  it("adds 250 ml glasses, edits water, and undoes a saved amount", () => {
    render(<Tracker />);
    fireEvent.click(screen.getByRole("button", { name: "1 glass" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit 250 ml water" }));
    fireEvent.change(screen.getByLabelText("Edit water (ml)"), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: "Update water" }));
    expect(screen.getByRole("button", { name: "Edit 300 ml water" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo last" }));
    expect(screen.queryByRole("button", { name: "Edit 300 ml water" })).not.toBeInTheDocument();
  });
  it("shows personal symptom tags with weekly diary entries", () => {
    render(<Tracker />);
    fireEvent.click(screen.getByRole("button", { name: "Night sweats" }));
    fireEvent.click(screen.getByRole("button", { name: "Week" }));
    expect(screen.getByText("Your tags: Night sweats")).toBeInTheDocument();
  });
});