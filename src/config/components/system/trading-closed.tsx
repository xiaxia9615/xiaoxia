import { SiteLayout } from "@/components/site/layout";

/** 交易关闭兜底页：合规降级后，交易相关路由统一渲染此组件。 */
export function TradingClosed() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-28 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">暂未开放</h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          该功能暂时关闭，感谢理解。
        </p>
      </div>
    </SiteLayout>
  );
}
