import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getQueueStats, retryFailedJob, type FailedJobItem } from "@/lib/api/admin";
import { toErrorMessage } from "@/lib/api/request";

/** 队列监控区块：待处理数量、失败任务列表、异常详情展开与重试。 */
export function SystemQueueSection() {
  const queryClient = useQueryClient();
  const [expandedJob, setExpandedJob] = useState<number | null>(null);

  const { data: queue, isLoading } = useQuery({
    queryKey: ["admin-system-queue"],
    queryFn: () => getQueueStats(),
    refetchInterval: 15000,
  });

  const retryMutation = useMutation({
    mutationFn: (uuid: string) => retryFailedJob(uuid),
    onSuccess: () => {
      toast.success("重试已提交", { description: "失败任务已重新入队。" });
      queryClient.invalidateQueries({ queryKey: ["admin-system-queue"] });
    },
    onError: (err) => {
      toast.error("重试失败", { description: toErrorMessage(err) });
    },
  });

  return (
    <section>
      <h3 className="mb-3 text-sm font-medium text-slate-300">队列监控</h3>
      {isLoading ? (
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> 加载中…
        </div>
      ) : queue ? (
        <div className="space-y-3">
          <div className="flex gap-6 rounded-lg border border-white/10 bg-black/40 px-6 py-3">
            <div>
              <span className="text-sm text-slate-500">待处理任务</span>
              <span className="ml-2 font-mono text-lg text-slate-200">
                {queue.pending}
              </span>
            </div>
            <div>
              <span className="text-sm text-slate-500">失败任务</span>
              <span
                className={
                  queue.failed.length > 0
                    ? "ml-2 font-mono text-lg text-red-400"
                    : "ml-2 font-mono text-lg text-slate-200"
                }
              >
                {queue.failed.length}
              </span>
            </div>
          </div>
          {queue.failed.length > 0 && (
            <div className="rounded-lg border border-red-500/20 bg-red-950/20">
              <div className="border-b border-red-500/10 px-4 py-2 text-sm font-medium text-red-300">
                失败任务列表
              </div>
              <div className="divide-y divide-white/5">
                {queue.failed.map((job: FailedJobItem) => (
                  <div key={job.id} className="px-4 py-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <code className="font-mono text-xs text-slate-400">
                          #{job.id}
                        </code>
                        <span className="text-xs text-slate-500">{job.queue}</span>
                        <span className="text-xs text-slate-600">{job.failed_at}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-white/10 text-slate-300 hover:bg-white/5"
                          onClick={() =>
                            setExpandedJob(expandedJob === job.id ? null : job.id)
                          }
                        >
                          {expandedJob === job.id ? "收起" : "详情"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                          disabled={retryMutation.isPending}
                          onClick={() => retryMutation.mutate(job.uuid)}
                        >
                          <RefreshCw className="mr-1 h-3 w-3" /> 重试
                        </Button>
                      </div>
                    </div>
                    {expandedJob === job.id && (
                      <pre className="mt-2 max-h-32 overflow-auto rounded bg-black/60 p-2 text-xs text-red-300">
                        {job.exception}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
