import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Boxes, Play, Terminal } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  callSkill,
  fetchSkillDetail,
  fetchSkills,
  toErrorMessage,
  type SkillCallResult,
  type SkillItem,
} from "@/lib/api";
import { formatPrice } from "@/data/products";
import { useAuth } from "@/features/account/auth-provider";
import { useRequireLogin } from "@/features/account/use-require-login";

/** 技能市场：列表 + 详情 + 调用。价格单位沿用 products.price（分）。 */
export function SkillPage() {
  const { user } = useAuth();
  const ready = useRequireLogin("/skills");
  const [active, setActive] = useState<SkillItem | null>(null);
  const [inputText, setInputText] = useState('{\n  "text": "你好"\n}');
  const [callResult, setCallResult] = useState<SkillCallResult | null>(null);

  const listQuery = useQuery({
    queryKey: ["skills"],
    queryFn: fetchSkills,
  });

  const detailQuery = useQuery({
    queryKey: ["skill-detail", active?.id],
    queryFn: () => fetchSkillDetail(active!.id),
    enabled: Boolean(active),
  });

  const callMutation = useMutation({
    mutationFn: async () => {
      if (!active) throw new Error("未选择技能");
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(inputText) as Record<string, unknown>;
      } catch {
        throw new Error("输入不是合法 JSON");
      }
      return callSkill(active.id, parsed);
    },
    onSuccess: (res) => {
      setCallResult(res);
      toast.success("调用成功", { description: `本次费用 ${formatPrice(res.billing.cost)}` });
    },
    onError: (err) => {
      toast.error("调用失败", { description: toErrorMessage(err) });
    },
  });

  if (!ready) {
    return null;
  }

  const list = listQuery.data?.list ?? [];

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <header className="mb-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            能力市场
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">技能市场</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            调用前请先在「API Key」页面创建密钥，调用费用从钱包余额扣除。
          </p>
        </header>

        {listQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card/60 py-16 text-center">
            <Boxes className="mx-auto size-10 text-muted-foreground/40" />
            <p className="mt-4 font-display text-xl text-foreground">暂无可用技能</p>
            <p className="mt-2 text-sm text-muted-foreground">技能上架后会出现在这里。</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {list.map((item) => (
              <article key={item.id} className="flex flex-col rounded-xl border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-foreground">{item.name}</h2>
                  <span className="shrink-0 rounded-full bg-clay/10 px-3 py-1 font-mono text-xs font-semibold text-clay">
                    {formatPrice(item.price)} / 次
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">
                  {item.description || "暂无描述"}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    提供者：{item.provider_name || "未知"}
                  </span>
                  <Button size="sm" className="h-9" onClick={() => setActive(item)}>
                    <Play className="size-3.5" />
                    查看与调用
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => {
          if (!open) {
            setActive(null);
            setCallResult(null);
            callMutation.reset();
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{active?.name}</DialogTitle>
            <DialogDescription>{active?.description || "暂无描述"}</DialogDescription>
          </DialogHeader>

          {detailQuery.isLoading ? (
            <Skeleton className="h-24 rounded-lg" />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg border bg-surface/50 p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-muted-foreground">调用方式</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">
                    {detailQuery.data?.detail?.method ?? "POST"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">单价</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">
                    {formatPrice(active?.price ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">提供者分成</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">
                    {detailQuery.data?.detail?.provider_share ?? 80}%
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">免费额度</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">
                    {detailQuery.data?.detail?.free_quota ?? 0} 次
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <Terminal className="size-4" />
                  调用参数（JSON）
                </p>
                <Textarea
                  className="min-h-28 font-mono text-xs"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
              </div>

              {callResult && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <p className="text-xs font-semibold text-emerald-600">调用结果</p>
                  <pre className="mt-2 max-h-40 overflow-auto font-mono text-xs text-foreground">
                    {JSON.stringify(callResult.result, null, 2)}
                  </pre>
                  <p className="mt-2 text-xs text-muted-foreground">
                    费用 {formatPrice(callResult.billing.cost)}（提供者 {" "}
                    {formatPrice(callResult.billing.provider)} / 平台 {" "}
                    {formatPrice(callResult.billing.platform)}）
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={() => {
                    setActive(null);
                    setCallResult(null);
                  }}
                >
                  关闭
                </Button>
                <Button
                  className="h-10"
                  disabled={callMutation.isPending || !user}
                  onClick={() => callMutation.mutate()}
                >
                  {callMutation.isPending ? "调用中…" : "发起调用"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}
