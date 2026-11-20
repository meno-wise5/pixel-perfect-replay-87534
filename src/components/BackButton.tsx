import { Link, useCanGoBack, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";

export function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { session } = useApp();
  const path = useRouterState({ select: (state) => state.location.pathname });
  if (["/", "/welcome", "/dashboard"].includes(path)) return null;
  return <div className="flex flex-wrap items-center gap-2">
    <Button variant="ghost" size="sm" aria-label="Back to previous page" title="Back to previous page" disabled={!canGoBack}
      onClick={() => { if (canGoBack) router.history.back(); }}>
      <ArrowLeft className="h-4 w-4" /> Back
    </Button>
    {session && <Button asChild variant="outline" size="sm">
      <Link to="/dashboard"><LayoutDashboard className="h-4 w-4" /> Back to dashboard</Link>
    </Button>}
  </div>;
}