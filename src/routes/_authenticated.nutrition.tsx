import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { NutritionWorkspace, type GenerateResult } from "@/components/NutritionWorkspace";
import { Button } from "@/components/ui/button";
import { getNutritionPreferences, getNutritionPlans, saveNutritionPreferences, deleteNutritionPreferences } from "@/lib/nutrition.functions";
import { requestNutritionPlan } from "@/lib/nutrition-plan.functions";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

const nutritionQuery = (owner: string) => queryOptions({ queryKey: ["my-nutrition", owner], queryFn: async () => {
  const [saved, plans] = await Promise.all([getNutritionPreferences(), getNutritionPlans()]);
  return { saved, plans };
} });
export const Route = createFileRoute("/_authenticated/nutrition")({
  loader: async ({ context }) => {
    const { data: { session } } = await supabase.auth.getSession();
    const owner = session?.user.id ?? 'signed-out';
    await context.queryClient.ensureQueryData(nutritionQuery(owner));
    return { owner };
  },
  head: () => ({ meta: [
    { title: "Nutrition Planner · MenoWise AI" },
    { name: "description", content: "Your private food preferences, dietary needs, lifestyle and nutrition goals." },
    { property: "og:title", content: "Nutrition Planner · MenoWise AI" },
    { property: "og:description", content: "Your private food preferences, dietary needs, lifestyle and nutrition goals." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NutritionPage,
  pendingComponent: () => <p role="status" className="py-8 text-muted-foreground">Loading your nutrition preferences…</p>,
  errorComponent: NutritionError,
});
function NutritionError() { const router = useRouter(); return <section role="alert" className="space-y-4 py-8"><p>Your nutrition preferences or plan history could not be loaded.</p><Button onClick={() => void router.invalidate()}>Try again</Button></section>; }
function NutritionPage() {
  const { session } = useApp();
  const { owner } = Route.useLoaderData();
  const query = nutritionQuery(owner);
  const { data } = useSuspenseQuery(query);
  const client = useQueryClient();
  const save = useServerFn(saveNutritionPreferences);
  const remove = useServerFn(deleteNutritionPreferences);
  const requestPlan = useServerFn(requestNutritionPlan);
  const refresh = useCallback(async () => { await client.invalidateQueries({ queryKey: ["my-nutrition", owner] }); }, [client, owner]);
  const generate = useCallback(async (requestId: string): Promise<GenerateResult> => {
    try {
      const result = await requestPlan({ data: { request_id: requestId } });
      if (result.ok) return { ok: true };
      if (result.reason === "auth") return { ok: false, message: "Your sign-in has expired. Please sign in again, then try again." };
      if (result.reason === "timeout") return { ok: false, message: "The meal plan service took too long to answer. Please try again." };
      return { ok: false, message: "Your meal plan could not be generated at that moment. Please try again." };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.startsWith("Unauthorized")) return { ok: false, message: "Your sign-in has expired. Please sign in again, then try again." };
      return { ok: false, message: message && message.length < 200 && !message.includes("[object") ? message : "Your meal plan could not be generated at that moment. Please try again." };
    }
  }, [requestPlan]);
  return <NutritionWorkspace key={session?.id ?? "signed-out"} saved={data.saved} plans={data.plans} onSave={async input => {
    const saved = await save({ data: input });
    client.setQueryData(query.queryKey, { ...data, saved });
  }} onDelete={async () => {
    await remove();
    client.setQueryData(query.queryKey, { saved: null, plans: data.plans.map(plan => ({ ...plan, preference_id: plan.preference_id === data.saved?.id ? null : plan.preference_id })) });
  }} onGenerate={generate} onRefresh={refresh} />;
}
