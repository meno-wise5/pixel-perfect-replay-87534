import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { QuestCompletion, QuestName } from "@/lib/wellness";
const { save, errorToast, successToast } = vi.hoisted(() => ({ save: vi.fn(), errorToast: vi.fn(), successToast: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: errorToast, success: successToast } }));
vi.mock("@/lib/store", () => ({
  useApp: () => {
    const [quests, setQuests] = useState<QuestCompletion[]>([]);
    return { quests, completeQuest: async (questName: QuestName) => {
      await save(questName);
      setQuests(prev => [{ id: questName, questName, completedAt: new Date().toISOString() }, ...prev]);
    } };
  },
}));
import { QuestActivities } from "./QuestActivities";
import { SYMPTOM_QUESTS, WELLNESS_QUESTS } from "@/lib/wellness";
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("quest completion", () => {
  it("records a symptom activity immediately without confirmation or duplicate saves", async () => {
    render(<QuestActivities activities={SYMPTOM_QUESTS} />);
    const first = screen.getAllByRole("button", { name: "Mark as Complete" })[0];
    if (!first) throw new Error("Missing completion action");
    fireEvent.click(first);
    await waitFor(() => expect(save).toHaveBeenCalledWith("Menstrual Changes"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Completed today" })).toBeDisabled());
    expect(screen.getByRole("list").textContent).toContain("Menstrual Changes");
    fireEvent.click(first);
    expect(save).toHaveBeenCalledTimes(1);
    expect(successToast).not.toHaveBeenCalled();
  });
  it("does not mark failed saves complete and allows retry", async () => {
    save.mockRejectedValueOnce(new Error("Offline"));
    render(<QuestActivities activities={WELLNESS_QUESTS} />);
    const first = screen.getAllByRole("button", { name: "Mark as Complete" })[0];
    if (!first) throw new Error("Missing completion action");
    fireEvent.click(first);
    await waitFor(() => expect(errorToast).toHaveBeenCalled());
    expect(screen.queryByRole("list")).toBeNull();
    expect(first).toBeEnabled();
    fireEvent.click(first);
    await waitFor(() => expect(screen.getByRole("list").textContent).toContain("Take a five-minute breathing pause"));
    expect(save).toHaveBeenCalledTimes(2);
  });
  it("keeps general and symptom completion lists separate", async () => {
    const view = render(<QuestActivities activities={SYMPTOM_QUESTS} />);
    const first = screen.getAllByRole("button", { name: "Mark as Complete" })[0];
    if (!first) throw new Error("Missing completion action");
    fireEvent.click(first);
    await waitFor(() => expect(screen.getByRole("list").textContent).toContain("Menstrual Changes"));
    view.rerender(<QuestActivities activities={WELLNESS_QUESTS} />);
    expect(screen.queryByRole("list")).toBeNull();
    view.rerender(<QuestActivities activities={SYMPTOM_QUESTS} />);
    expect(screen.getByRole("list").textContent).toContain("Menstrual Changes");
  });
});