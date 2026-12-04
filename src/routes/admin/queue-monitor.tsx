import { createFileRoute } from "@tanstack/react-router";
import { QueueMonitorPage } from "@/features/admin/queue-monitor-page";

export const Route = createFileRoute("/admin/queue-monitor")({
  component: QueueMonitorPage,
});
