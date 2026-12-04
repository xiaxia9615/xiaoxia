import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/lib/auth/guard";
import { WalletPage } from "@/features/wallet/wallet-page";

export const Route = createFileRoute("/wallet")({
  beforeLoad: requireAuth,
  component: WalletPage,
});
