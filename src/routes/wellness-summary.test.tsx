import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const { save, request } = vi.hoisted(() => ({ save: vi.fn(), request: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/components/AppShell", () => ({ PageHeader: ({ title, subtitle }: { title: string; subtitle: string }) => <header><h1>{title}</h1><p>{subtitle}</p></header> }));
vi.mock("@/lib/wellness-summary.functions", () => ({ saveWellnessConsent: save, requestWellnessSummary: request, listWellnessRecords: vi.fn() }));
import { WellnessSummary } from "./_authenticated.wellness-summary";
import { WELLNESS_CONSENT_VERSION } from "@/lib/wellness-content";
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const consent = { granted: true, consent_version: WELLNESS_CONSENT_VERSION, consent_timestamp: "2026-11-20T00:00:00Z" };
function renderPage(granted = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(["wellness-records"], { consent: granted ? consent : null, summaries: [] });
  return render(<QueryClientProvider client={client}><WellnessSummary /></QueryClientProvider>);
}
describe("Wellness consent controls", () => {
  it("keeps generation disabled without saved consent", () => {
    renderPage(); expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeDisabled(); expect(screen.getByRole("checkbox")).not.toBeChecked(); expect(save).not.toHaveBeenCalled();
  });
  it("waits for successful consent saving before enabling generation", async () => {
    let resolve: (value: unknown) => void = () => {};
    save.mockImplementation(() => new Promise(r => { resolve = r; })); renderPage();
    fireEvent.click(screen.getByRole("checkbox")); expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeDisabled();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save AI processing agreement" }));
    resolve(consent); await waitFor(() => expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeEnabled());
    expect(save).toHaveBeenCalledWith({ data: { granted: true } });
  });
  it("blocks generation if saving consent fails", async () => {
    save.mockRejectedValue(new Error("save failed")); renderPage(); fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Save AI processing agreement" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument()); expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeDisabled();
  });
  it("persists withdrawal and disables generation", async () => {
    save.mockResolvedValue({ ...consent, granted: false }); renderPage(true); fireEvent.click(screen.getByRole("button", { name: "Withdraw AI processing agreement" }));
    await waitFor(() => expect(screen.getByRole("checkbox")).not.toBeChecked()); expect(save).toHaveBeenCalledWith({ data: { granted: false } }); expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeDisabled();
  });
  it("prevents concurrent submissions", async () => {
    request.mockImplementation(() => new Promise(() => {})); renderPage(true);
    const button = screen.getByRole("button", { name: "Generate Wellness Summary" }); fireEvent.click(button); fireEvent.click(button);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("reuses the request ID after an unconfirmed save", async () => {
    request.mockResolvedValue({ ok: false, code: "save_failed", message: "Not saved yet." }); renderPage(true);
    fireEvent.click(screen.getByRole("button", { name: "Generate Wellness Summary" }));
    await screen.findByRole("button", { name: "Try again" });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    const first = request.mock.calls[0]?.[0] as { data: { request_id: string } } | undefined;
    const second = request.mock.calls[1]?.[0] as { data: { request_id: string } } | undefined;
    expect(first?.data.request_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(second?.data.request_id).toBe(first?.data.request_id);
  });
});
