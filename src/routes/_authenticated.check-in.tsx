import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/check-in")({
  beforeLoad: () => { throw redirect({ to: "/track", replace: true }); },
});
