import { wellnessSections } from "./wellness-content";

export const WELLNESS_PDF_NOTE = "For discussion with your healthcare professional; not medical advice.";

export async function downloadWellnessPdf(content: unknown, createdAt?: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const width = doc.internal.pageSize.getWidth() - 36;
  const bottom = doc.internal.pageSize.getHeight() - 18;
  let y = 22;
  const write = (text: string, size: number, bold = false, gap = 6) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size);
    for (const line of doc.splitTextToSize(text, width) as string[]) {
      if (y > bottom) { doc.addPage(); y = 20; }
      doc.text(line, 18, y); y += size * 0.5;
    }
    y += gap;
  };
  const date = createdAt ? new Date(createdAt) : new Date();
  doc.setTextColor(133, 63, 120); write("MenoWise AI · Wellness Summary", 18, true, 2);
  doc.setTextColor(57, 51, 59); write(date.toLocaleDateString(), 10, false, 8);
  for (const s of wellnessSections(content)) { write(s.title, 13, true, 2); write(s.text, 11); }
  doc.setTextColor(110, 100, 110); write(WELLNESS_PDF_NOTE, 9, false, 0);
  doc.save(`menowise-wellness-summary-${date.toISOString().slice(0, 10)}.pdf`);
}
