import { MEAL_COLUMNS, readMealPlan } from "@/lib/meal-plan";

type PlanForPdf = { created_at: string; review_status: string; plan_content: unknown };

export async function downloadPlanPdf(plan: PlanForPdf) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape" });
  const date = new Date(plan.created_at);
  const view = readMealPlan(plan.plan_content);
  doc.setFontSize(16);
  doc.text("MenoWise AI — 7-day meal plan", 14, 16);
  doc.setFontSize(10);
  doc.text(`${date.toLocaleString()} · Review status: ${plan.review_status}`, 14, 23);
  autoTable(doc, {
    startY: 28,
    head: [MEAL_COLUMNS.map(([, label]) => label)],
    body: view.rows.length ? view.rows.map(r => MEAL_COLUMNS.map(([k]) => r[k])) : [["This plan has no readable content yet.", "", "", "", "", ""]],
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [133, 63, 120] },
  });
  let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 28) + 8;
  doc.setFontSize(8);
  for (const t of [view.review_note, view.disclaimer || "General information only, not medical advice."].filter(Boolean)) {
    const lines = doc.splitTextToSize(t, 265);
    if (y + lines.length * 4 > 200) { doc.addPage(); y = 15; }
    doc.text(lines, 14, y); y += lines.length * 4 + 3;
  }
  doc.save(`meno-meal-plan-${date.toISOString().slice(0, 10)}.pdf`);
}
