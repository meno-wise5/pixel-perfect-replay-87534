import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/symptoms")({
  beforeLoad: () => { throw redirect({ to: "/track", replace: true }); },
});
