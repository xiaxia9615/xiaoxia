import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Info, Link2, Network } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  bindDistributor,
  fetchDistributorRelation,
  toErrorMessage,
} from "@/lib/api";
import { useAuth } from "@/features/account/auth-provider";
import { useRequireLogin } from "@/features/account/use-require-login";

/** 分销关系：查询上级达人 + 一次性绑定。 */
export function DistributorPage() {
  const { user } = useAuth();
  const ready = useRequireLogin("/distributor");
  const queryClient = useQueryClient();
  const [distributorId, setDistributorId] = useState("");

  const relationQuery = useQuery({
    queryKey: ["distributor-relation"],
    queryFn: fetchDistributorRelation,
    enabled: Boolean(user),
  });

  const bindMutation = useMutation({
    mutationFn: (id: number) => bindDistributor(id),
    onSuccess: (rel) => {
      toast.success("绑定成功", {
        description: `上级达人：${rel.distributor_name || rel.distributor_id}`,
      });
      setDistributorId("");
      void queryClient.invalidateQueries({ queryKey: ["distributor-relation"] });
    },
    onError: (err) => {
      toast.error("绑定失败", { description: toErrorMessage(err) });
    },
  });

  if (!ready) {
    return null;
  }

  const relation = relationQuery.data;
  const parsedId = Number(distributorId);
  const canSubmit = Number.isInteger(parsedId) && parsedId > 0 && !bindMutation.isPending;

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <header className="mb-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            分销
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">我的上级达人</h1>
        </header>

        {relationQuery.isLoading ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : relation ? (
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Network className="h-4 w-4" />
              <span className="text-xs">已绑定</span>
            </div>
            <p className="mt-2 font-display text-xl font-semibold text-foreground">
              {relation.distributor_name || `用户 #${relation.distributor_id}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              达人 ID：{relation.distributor_id}
              {relation.created_at ? ` · 绑定时间 ${relation.created_at}` : ""}
            </p>
          </section>
        ) : (
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Link2 className="h-4 w-4" />
              <span className="text-xs">未绑定</span>
            </div>
            <div className="mt-4 flex gap-3">
              <Input
                type="number"
                min="1"
                placeholder="输入上级达人用户 ID"
                className="h-10 max-w-xs"
                value={distributorId}
                onChange={(e) => setDistributorId(e.target.value)}
              />
              <Button
                className="h-10"
                disabled={!canSubmit}
                onClick={() => bindMutation.mutate(parsedId)}
              >
                绑定达人
              </Button>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              每个账号仅可绑定一次，绑定后不可更改；不可绑定自己。
            </p>
          </section>
        )}
      </main>
    </SiteLayout>
  );
}
