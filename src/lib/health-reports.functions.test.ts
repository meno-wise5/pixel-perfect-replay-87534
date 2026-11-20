import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { File as NativeFile } from "node:buffer";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: (args: unknown) => unknown) => handler };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { uploadHealthReport, reportAccess, deleteHealthReport } from "./health-reports.functions";
const id = "11111111-1111-4111-8111-111111111111";
function fixture(metadataError = false, exists = true) {
  const upload = vi.fn(async () => ({ error: null })), remove = vi.fn(async () => ({ error: null }));
  const createSignedUrl = vi.fn(async () => ({ error: null, data: { signedUrl: "https://example.com/storage/v1/object/sign/health-reports/owner/file?token=test" } }));
  const insert = vi.fn(async () => ({ error: metadataError ? {} : null }));
  const eq = vi.fn(() => chain);
  const chain = { select: vi.fn(() => chain), eq, single: vi.fn(async () => ({ error: exists ? null : {}, data: exists ? { file_path: "owner/file/report.pdf", file_name: "report.pdf" } : null })), delete: vi.fn(() => ({ eq: () => ({ eq: async () => ({ error: null }) }) })), insert };
  return { upload, remove, insert, eq, createSignedUrl, context: { userId: "owner", supabase: { from: () => chain, storage: { from: () => ({ upload, remove, createSignedUrl }) } } } };
}
const call = (fn: unknown, args: unknown) => (fn as (input: unknown) => Promise<unknown>)(args);
beforeEach(() => vi.stubGlobal("File", NativeFile));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
function reportForm(text: string) {
  const file = new NativeFile([text], "report.pdf", { type: "application/pdf" });
  return { get: (key: string) => key === "file" ? file : key === "user_id" ? "attacker" : "" };
}
describe("report storage boundaries", () => {
  it("uploads and inserts metadata using the verified owner, not client user input", async () => {
    const f = fixture(); const form = reportForm("%PDF-1.4 sample");
    await call(uploadHealthReport, { data: form, context: f.context });
    expect(f.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "owner", file_type: "application/pdf" }));
    expect(f.upload.mock.calls.length).toBe(1);
  });
  it("cleans up the file when metadata saving fails", async () => {
    const f = fixture(true); const form = reportForm("%PDF-1.4");
    await expect(call(uploadHealthReport, { data: form, context: f.context })).rejects.toThrow("incomplete upload was removed");
    expect(f.remove).toHaveBeenCalledTimes(1);
  });
  it("refuses renamed executable content before upload", async () => {
    const f = fixture(); const form = reportForm("not a PDF");
    await expect(call(uploadHealthReport, { data: form, context: f.context })).rejects.toThrow("does not match");
    expect(f.upload).not.toHaveBeenCalled();
  });
  it("limits signed access to 60 seconds and scopes the lookup to the owner", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://example.com"); const f = fixture();
    await call(reportAccess, { data: { id, download: false }, context: f.context });
    expect(f.eq).toHaveBeenCalledWith("user_id", "owner");
    expect(f.createSignedUrl).toHaveBeenCalledWith("owner/file/report.pdf", 60, {});
  });
  it("does not sign or delete files without an owned metadata record", async () => {
    const f = fixture(false, false);
    await expect(call(reportAccess, { data: { id, download: false }, context: f.context })).rejects.toThrow("not found");
    await expect(call(deleteHealthReport, { data: { id }, context: f.context })).rejects.toThrow("not found");
    expect(f.createSignedUrl).not.toHaveBeenCalled(); expect(f.remove).not.toHaveBeenCalled();
  });
});