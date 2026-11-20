import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BackButton } from "./BackButton";

const state = vi.hoisted(() => ({ canGoBack: true, session: null as null | { id: string }, back: vi.fn(), navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useCanGoBack: () => state.canGoBack, useRouter: () => ({ history: { back: state.back }, navigate: state.navigate }) }));
vi.mock("@/lib/store", () => ({ useApp: () => ({ session: state.session }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); state.canGoBack = true; state.session = null; });

describe("previous-page navigation", () => {
  it("returns to the previous history entry rather than a fixed page", () => {
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.back).toHaveBeenCalledTimes(1);
    expect(state.navigate).not.toHaveBeenCalled();
  });
  it("uses the dashboard when a signed-in visitor has no previous entry", () => {
    state.canGoBack = false; state.session = { id: "test" };
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.navigate).toHaveBeenCalledWith({ to: "/dashboard" });
    expect(state.back).not.toHaveBeenCalled();
  });
  it("uses the welcome page when a signed-out visitor has no previous entry", () => {
    state.canGoBack = false;
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.navigate).toHaveBeenCalledWith({ to: "/" });
  });
});