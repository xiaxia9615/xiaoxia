import { useQuery } from "@tanstack/react-query";
import { Loader2, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { getSystemHealth } from "@/lib/api/admin";

/** 健康状态圆点：正常绿色勾，异常红色叉。 */
function HealthDot({ ok }: { ok: boolean }) {
  return ok ? (
    <CheckCircle className="h-4 w-4 text-emerald-400" />
  ) : (
    <XCircle className="h-4 w-4 text-red-400" />
  );
}

/** 服务健康区块：展示数据库、缓存、Nginx、PHP-FPM、队列 Worker 状态。 */
export function SystemHealthSection() {
  const { data: health, isLoading } = useQuery({
    queryKey: ["admin-system-health"],
    queryFn: () => getSystemHealth(),
    refetchInterval: 30000,
  });

  const items: Array<{ label: string; value: boolean | string }> = health
    ? [
        { label: "数据库", value: health.db },
        { label: "缓存", value: health.cache },
        { label: "Nginx", value: health.nginx },
        { label: "PHP-FPM", value: health["php-fpm"] },
        { label: "队列 Worker", value: health.worker },
      ]
    : [];

  return (
    <section>
      <h3 className="mb-3 text-sm font-medium text-slate-300">服务健康</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {isLoading ? (
          <div className="col-span-5 flex items-center gap-2 text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> 加载中…
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-4 py-3"
            >
              {typeof item.value === "boolean" ? (
                <HealthDot ok={item.value} />
              ) : (
                <AlertCircle
                  className={
                    item.value === "ok"
                      ? "h-4 w-4 text-emerald-400"
                      : "h-4 w-4 text-amber-400"
                  }
                />
              )}
              <div>
                <div className="text-xs text-slate-500">{item.label}</div>
                <div className="text-sm text-slate-200">
                  {typeof item.value === "boolean"
                    ? item.value
                      ? "正常"
                      : "异常"
                    : item.value}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
