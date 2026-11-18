import { MEAL_COLUMNS, type MealPlanView } from "@/lib/meal-plan";

type PlanForPdf = { created_at: string; review_status: string; plan_content: unknown };

// Builds a landscape PDF whose table matches the on-screen 7-day plan table exactly:
// same columns, same rows, same cells. Nothing is added or invented.
export async function downloadPlanViewPdf(view: MealPlanView, meta: { created_at?: string; review_status: string }) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape" });
  const date = meta.created_at ? new Date(meta.created_at) : new Date();
  doc.setFontSize(16);
  doc.text("MenoWise AI — 7-day meal plan", 14, 16);
  doc.setFontSize(10);
  doc.text(`${date.toLocaleString()} · Review status: ${meta.review_status}`, 14, 23);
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

export async function downloadPlanPdf(plan: PlanForPdf) {
  const { readMealPlan } = await import("@/lib/meal-plan");
  await downloadPlanViewPdf(readMealPlan(plan.plan_content), { created_at: plan.created_at, review_status: plan.review_status });
}
