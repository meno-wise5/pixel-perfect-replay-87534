import { planTable, sourceLines } from "@/lib/plan-content";

type PlanForPdf = { created_at: string; review_status: string; plan_content: unknown; source_references: unknown };

export async function downloadPlanPdf(plan: PlanForPdf) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape" });
  const date = new Date(plan.created_at);
  doc.setFontSize(16);
  doc.text("MenoWise AI — Meal plan", 14, 16);
  doc.setFontSize(10);
  doc.text(`${date.toLocaleString()} · ${plan.review_status}`, 14, 23);
  const table = planTable(plan.plan_content);
  autoTable(doc, {
    startY: 28,
    head: [table.columns.length ? table.columns : ["Plan"]],
    body: table.rows.length ? table.rows : [["This plan has no readable content yet."]],
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [133, 63, 120] },
  });
  let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 28) + 8;
  const sources = sourceLines(plan.source_references);
  if (sources.length) {
    doc.setFontSize(11); doc.text("Sources", 14, y); y += 5; doc.setFontSize(8);
    for (const s of sources) {
      const lines = doc.splitTextToSize(s, 265);
      if (y + lines.length * 4 > 200) { doc.addPage(); y = 15; }
      doc.text(lines, 14, y); y += lines.length * 4;
    }
  }
  doc.setFontSize(8);
  doc.text("General information only, not medical advice.", 14, 205);
  doc.save(`meno-meal-plan-${date.toISOString().slice(0, 10)}.pdf`);
}
