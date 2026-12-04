import { createFileRoute } from "@tanstack/react-router";
import { AdminApiKeysPage } from "@/features/admin/admin-api-keys-page";

export const Route = createFileRoute("/admin/api-keys")({
  component: AdminApiKeysPage,
});
