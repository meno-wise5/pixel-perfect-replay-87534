import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BackButton } from "./BackButton";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({ path: "/track", canGoBack: true, session: null as null | { id: string }, back: vi.fn(), navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a>, useRouterState: () => state.path, useCanGoBack: () => state.canGoBack, useRouter: () => ({ history: { back: state.back }, navigate: state.navigate }) }));
vi.mock("@/lib/store", () => ({ useApp: () => ({ session: state.session }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); state.path = "/track"; state.canGoBack = true; state.session = null; });

describe("previous-page navigation", () => {
  it.each(["/", "/welcome", "/dashboard", "/auth", "/reset-password", "/period"])("provides previous-page navigation and direct dashboard access on %s", (path) => {
    state.path = path;
    state.session = { id: "test" };
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.back).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Back to Dashboard" }).getAttribute("href")).toBe("/dashboard");
  });
  it("returns to the previous history entry rather than a fixed page", () => {
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.back).toHaveBeenCalledTimes(1);
    expect(state.navigate).not.toHaveBeenCalled();
  });
  it("disables Back when a signed-in visitor has no previous entry", () => {
    state.canGoBack = false; state.session = { id: "test" };
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(screen.getByRole("button", { name: "Back to previous page" }).hasAttribute("disabled")).toBe(true);
    expect(state.navigate).not.toHaveBeenCalled();
    expect(state.back).not.toHaveBeenCalled();
  });
  it("does not redirect a signed-out visitor with no previous entry", () => {
    state.canGoBack = false;
    render(<BackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back to previous page" }));
    expect(state.navigate).not.toHaveBeenCalled();
    expect(state.back).not.toHaveBeenCalled();
  });
  it("provides a separate dashboard link for signed-in visitors", () => {
    state.session = { id: "test" };
    render(<BackButton />);
    expect(screen.getByRole("link", { name: "Back to Dashboard" }).getAttribute("href")).toBe("/dashboard");
  });
});