import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Coins, Lock, Snowflake, Wallet } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchWalletBalance,
  toErrorMessage,
  walletDeposit,
  walletFreeze,
} from "@/lib/api";
import { formatMilliAmount } from "@/lib/utils";
import { useAuth } from "@/features/account/auth-provider";
import { useRequireLogin } from "@/features/account/use-require-login";

/** 元字符串 -> 毫整数；非法或非正数返回 0。 */
function yuanToMilli(value: string): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 1000);
}

/**
 * 我的钱包：余额查询 + 充值下单 + 资金冻结。
 *
 * 金额单位说明：后端 wallets 表以「毫」存储（1 元 = 1000 毫），
 * 展示统一使用 formatMilliAmount（÷1000），输入以元为单位再转换为毫提交。
 */
export function WalletPage() {
  const { user } = useAuth();
  const ready = useRequireLogin("/wallet");
  const queryClient = useQueryClient();
  const [depositYuan, setDepositYuan] = useState("");
  const [freezeYuan, setFreezeYuan] = useState("");

  const balanceQuery = useQuery({
    queryKey: ["wallet-balance"],
    queryFn: fetchWalletBalance,
    enabled: Boolean(user),
  });

  const depositMutation = useMutation({
    mutationFn: (amount: number) => walletDeposit(amount),
    onSuccess: (res) => {
      toast.success("充值订单已创建", {
        description: `订单号 ${res.order_no}，请完成支付后余额自动到账。`,
      });
      setDepositYuan("");
      void queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });
    },
    onError: (err) => {
      toast.error("充值失败", { description: toErrorMessage(err) });
    },
  });

  const freezeMutation = useMutation({
    mutationFn: (amount: number) => walletFreeze(amount),
    onSuccess: () => {
      toast.success("资金已冻结", { description: "冻结金额可在后续释放。" });
      setFreezeYuan("");
      void queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });
    },
    onError: (err) => {
      toast.error("冻结失败", { description: toErrorMessage(err) });
    },
  });

  if (!ready) {
    return null;
  }

  const data = balanceQuery.data;
  const depositMilli = yuanToMilli(depositYuan);
  const freezeMilli = yuanToMilli(freezeYuan);

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <header className="mb-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            我的资产
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">钱包</h1>
        </header>

        {balanceQuery.isLoading ? (
          <Skeleton className="h-32 rounded-xl" />
        ) : data ? (
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border bg-card p-5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Wallet className="h-4 w-4" />
                <span className="text-xs">可用余额</span>
              </div>
              <p className="mt-2 font-display text-2xl font-semibold text-foreground">
                {formatMilliAmount(data.balance)}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Snowflake className="h-4 w-4" />
                <span className="text-xs">冻结余额</span>
              </div>
              <p className="mt-2 font-display text-2xl font-semibold text-foreground">
                {formatMilliAmount(data.frozen_balance)}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed bg-card/60 py-12 text-center">
            <Coins className="mx-auto size-8 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">余额加载失败，请稍后重试。</p>
          </div>
        )}

        <section className="mt-8 rounded-xl border bg-card p-5">
          <h2 className="font-display text-lg font-semibold text-foreground">充值</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            输入充值金额（元），提交后生成支付订单并返回支付参数。
          </p>
          <div className="mt-4 flex gap-3">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="例如 50.00"
              className="h-10 max-w-xs"
              value={depositYuan}
              onChange={(e) => setDepositYuan(e.target.value)}
            />
            <Button
              className="h-10"
              disabled={depositMilli <= 0 || depositMutation.isPending}
              onClick={() => depositMutation.mutate(depositMilli)}
            >
              提交充值
            </Button>
          </div>
        </section>

        <section className="mt-4 rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Lock className="h-4 w-4" />
            冻结资金
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            将可用余额转入冻结余额，余额不足时后端将拒绝本次操作。
          </p>
          <div className="mt-4 flex gap-3">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="例如 10.00"
              className="h-10 max-w-xs"
              value={freezeYuan}
              onChange={(e) => setFreezeYuan(e.target.value)}
            />
            <Button
              variant="outline"
              className="h-10"
              disabled={freezeMilli <= 0 || freezeMutation.isPending}
              onClick={() => freezeMutation.mutate(freezeMilli)}
            >
              确认冻结
            </Button>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
