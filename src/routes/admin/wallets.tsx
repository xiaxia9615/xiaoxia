import { createFileRoute } from "@tanstack/react-router";
import { WalletsPage } from "@/features/admin/wallets-page";

export const Route = createFileRoute("/admin/wallets")({
  component: WalletsPage,
});
