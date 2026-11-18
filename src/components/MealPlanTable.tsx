import { MEAL_COLUMNS, needsReview, type MealPlanView } from "@/lib/meal-plan";

export function MealPlanTable({ view, reviewStatus }: { view: MealPlanView; reviewStatus: string }) {
  return <div className="space-y-3">
    {view.rows.length === 0 ? <p className="text-sm text-muted-foreground">This plan has no readable meals yet.</p> :
      <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm">
        <thead><tr>{MEAL_COLUMNS.map(([k, label]) => <th key={k} scope="col" className="border-b border-border px-2 py-2 font-semibold">{label}</th>)}</tr></thead>
        <tbody>{view.rows.map((row, i) => <tr key={i} className="align-top">{MEAL_COLUMNS.map(([k]) => {
          const cell = row[k];
          return k === "day"
            ? <th key={k} scope="row" className="border-b border-border px-2 py-2 font-medium">{cell ? (/^day\b/i.test(cell) ? cell : `Day ${cell}`) : ""}</th>
            : <td key={k} className={needsReview(cell) ? "border-b border-border bg-muted px-2 py-2 italic text-muted-foreground" : "border-b border-border px-2 py-2"}>{cell}</td>;
        })}</tr>)}</tbody>
      </table></div>}
    <span className="inline-block rounded-full bg-sunshine/20 px-3 py-1 text-xs font-semibold">Review status: {reviewStatus}</span>
    {view.review_note && <p className="text-sm text-muted-foreground">{view.review_note}</p>}
    {view.disclaimer && <p className="text-xs text-muted-foreground">{view.disclaimer}</p>}
  </div>;
}
