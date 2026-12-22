import { createFileRoute } from "@tanstack/react-router";
import { TradingClosed } from "@/components/system/trading-closed";

export const Route = createFileRoute("/orders_/$orderId")({
  component: TradingClosed,
});
