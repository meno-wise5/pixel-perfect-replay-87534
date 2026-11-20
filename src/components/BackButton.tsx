import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";

export function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { session } = useApp();
  return <Button variant="ghost" size="sm" aria-label="Back to previous page" title="Back to previous page"
    onClick={() => { if (canGoBack) router.history.back(); else void router.navigate({ to: session ? "/dashboard" : "/" }); }}>
    <ArrowLeft className="h-4 w-4" /> Back
  </Button>;
}