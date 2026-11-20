import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WellnessSummary } from "./_authenticated.wellness-summary";
import type { Tables } from "@/integrations/supabase/types";

afterEach(cleanup);

const report = { id: "r1", user_id: "owner", file_name: "blood-work.pdf", file_path: "owner/r1/blood-work.pdf", file_type: "application/pdf", file_size: 1234, report_category: null, report_date: null, processing_status: "uploaded", created_at: "2026-11-18T10:00:00.000Z", updated_at: "2026-11-18T10:00:00.000Z" } as unknown as Tables<"health_reports">;
const doctor = { id: "d1", user_id: "owner", start_date: "2026-10-01", end_date: "2026-10-31", summary: "s", module_status: {}, generated_at: "2026-11-18T10:00:00.000Z", created_at: "2026-11-18T10:00:00.000Z", updated_at: "2026-11-18T10:00:00.000Z" } as unknown as Tables<"doctor_visit_summaries">;
const summary = { id: "w1", user_id: "owner", doctor_summary_id: "d1", report_ids: ["r1"], request_id: "req-1", wellness_content: { summary: "Your saved summary text." }, user_comments: null, ai_consent: true, created_at: "2026-11-18T10:00:00.000Z", updated_at: "2026-11-18T10:00:00.000Z" } as unknown as Tables<"wellness_summaries">;

function renderPage(records: { reports: unknown[]; doctors: unknown[]; summaries: unknown[] }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["health-records"], records);
  return render(<QueryClientProvider client={client}><WellnessSummary /></QueryClientProvider>);
}

const empty = { reports: [], doctors: [], summaries: [] };

describe("wellness summary page", () => {
  it("shows only the Generate Wellness Summary button in the prepare section", () => {
    renderPage(empty);
    expect(screen.getByRole("heading", { name: "Prepare your summary" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Wellness Summary" })).toBeInTheDocument();
    expect(screen.queryByText("No saved Doctor-Visit Summary yet.")).toBeNull();
    expect(screen.queryByText(/No health reports uploaded/)).toBeNull();
    expect(screen.queryByText("Comments (optional)")).toBeNull();
    expect(screen.queryByText(/I agree to share these selected reports/)).toBeNull();
    expect(screen.queryByText(/Wellness Summary generation is not connected yet/)).toBeNull();
  });

  it("drops the reports upload link, comments field and record pickers", () => {
    renderPage({ reports: [report], doctors: [doctor], summaries: [] });
    expect(document.querySelector('a[href="/reports"]')).toBeNull();
    expect(document.querySelector("#wellness-comments")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByText("blood-work.pdf")).toBeNull();
  });

  it("shows the consent text and keeps the button disabled until agreed", () => {
    renderPage(empty);
    const button = screen.getByRole("button", { name: "Generate Wellness Summary" });
    expect(screen.getByText("Consent for AI-Powered Wellness Summary")).toBeInTheDocument();
    expect(screen.getByText("I have read and agree to the above.")).toBeInTheDocument();
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(button).toBeEnabled();
  });

  it("keeps the Previous Wellness Summaries section and its saved entries", () => {
    renderPage({ reports: [], doctors: [], summaries: [summary] });
    expect(screen.getByRole("heading", { name: "Previous Wellness Summaries" })).toBeInTheDocument();
    expect(screen.getByText(/Your saved summary text\./)).toBeInTheDocument();
    expect(screen.getByText(/not medical advice/)).toBeInTheDocument();
  });

  it("says nothing is saved yet when there are no previous summaries", () => {
    renderPage(empty);
    expect(screen.getByText("No Wellness Summaries saved yet.")).toBeInTheDocument();
  });
});
