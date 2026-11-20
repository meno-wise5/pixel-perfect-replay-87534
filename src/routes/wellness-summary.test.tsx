import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WellnessSummary } from "./_authenticated.wellness-summary";
import type { Tables } from "@/integrations/supabase/types";

afterEach(cleanup);

const report = { id: "r1", user_id: "owner", file_name: "blood-work.pdf", file_path: "owner/r1/blood-work.pdf", file_type: "application/pdf", file_size: 1234, report_category: null, report_date: null, processing_status: "uploaded", created_at: "2026-11-18T10:00:00.000Z", updated_at: "2026-11-18T10:00:00.000Z" } as unknown as Tables<"health_reports">;
const doctor = { id: "d1", user_id: "owner", start_date: "2026-10-01", end_date: "2026-10-31", summary: "s", module_status: {}, generated_at: "2026-11-18T10:00:00.000Z", created_at: "2026-11-18T10:00:00.000Z", updated_at: "2026-11-18T10:00:00.000Z" } as unknown as Tables<"doctor_visit_summaries">;

function renderPage(records: { reports: unknown[]; doctors: unknown[]; summaries: unknown[] }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["health-records"], records);
  return render(<QueryClientProvider client={client}><WellnessSummary /></QueryClientProvider>);
}

describe("wellness summary page", () => {
  it("does not offer to generate a Doctor-Visit Summary when none is saved", () => {
    renderPage({ reports: [report], doctors: [], summaries: [] });
    expect(screen.getByText("No saved Doctor-Visit Summary yet.")).toBeInTheDocument();
    expect(screen.queryByText(/Generate a Doctor-Visit Summary/)).toBeNull();
    expect(document.querySelector('a[href="/doctor-summary"]')).toBeNull();
  });
  it("lists saved Doctor-Visit Summaries for selection without a generation link", () => {
    renderPage({ reports: [report], doctors: [doctor], summaries: [] });
    expect(screen.getByRole("radio", { name: "2026-10-01 to 2026-10-31" })).toBeInTheDocument();
    expect(document.querySelector('a[href="/doctor-summary"]')).toBeNull();
  });
});
