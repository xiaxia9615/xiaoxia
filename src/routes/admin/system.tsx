import { createFileRoute } from "@tanstack/react-router";
import { AdminPageLayout } from "@/config/components/admin/AdminPageLayout";
import { SystemHealthSection } from "@/features/admin/system-health-section";
import { SystemQueueSection } from "@/features/admin/system-queue-section";
import { SystemBackupsSection } from "@/features/admin/system-backups-section";
import { SystemLogsSection } from "@/features/admin/system-logs-section";

/** 系统设置页：仅做区块编排，各区块自带数据查询与交互。 */
function SystemPage() {
  return (
    <AdminPageLayout title="系统设置" description="系统健康、队列监控、备份与日志">
      <div className="space-y-6">
        <SystemHealthSection />
        <SystemQueueSection />
        <SystemBackupsSection />
        <SystemLogsSection />
      </div>
    </AdminPageLayout>
  );
}

export const Route = createFileRoute("/admin/system")({
  component: SystemPage,
});
