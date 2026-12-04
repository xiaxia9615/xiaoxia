import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/lib/auth/guard";
import { ApiKeyPage } from "@/features/apikey/apikey-page";

export const Route = createFileRoute("/api-keys")({
  beforeLoad: requireAuth,
  component: ApiKeyPage,
});
