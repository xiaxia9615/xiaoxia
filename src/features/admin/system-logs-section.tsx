import { useQuery } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getSystemLogs } from "@/lib/api/admin";

/** 最近日志区块：以 pre 形式在滚动区域内展示日志行。 */
export function SystemLogsSection() {
  const { data: logs } = useQuery({
    queryKey: ["admin-system-logs"],
    queryFn: () => getSystemLogs(),
  });

  return (
    <section>
      <h3 className="mb-3 text-sm font-medium text-slate-300">最近日志</h3>
      {logs && logs.length > 0 ? (
        <ScrollArea className="h-64 rounded-lg border border-white/10 bg-black/60">
          <pre className="p-3 text-xs leading-relaxed text-slate-400">{logs.join("\n")}</pre>
        </ScrollArea>
      ) : (
        <p className="text-sm text-slate-500">暂无日志</p>
      )}
    </section>
  );
}
