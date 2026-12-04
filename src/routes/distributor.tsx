import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/lib/auth/guard";
import { DistributorPage } from "@/features/distributor/distributor-page";

export const Route = createFileRoute("/distributor")({
  beforeLoad: requireAuth,
  component: DistributorPage,
});
