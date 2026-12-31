import { ExternalLink, Sparkles } from "lucide-react";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import { SKILL_SHOWCASE } from "@/data/skills";

/** 技能橱窗：静态展示，不依赖登录与后端调用；成交跳转外部持牌平台。 */
export function SkillPage() {
  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <header className="mb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            Skills & Tools
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">技能与工具</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            独立开发的 Agent Skill：可用于代码评审与 CI 门禁。付费款交易在支付宝 SkillPay 完成，免费款开源在 GitHub。
          </p>
        </header>

        <div className="grid gap-5 md:grid-cols-2">
          {SKILL_SHOWCASE.map((item) => (
            <article
              key={item.id}
              className="flex flex-col rounded-xl border bg-card p-6 transition-colors hover:border-clay/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">{item.name}</h2>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">{item.nameEn}</p>
                </div>
                <span
                  className={
                    item.status === "paid"
                      ? "shrink-0 rounded-full bg-clay/10 px-3 py-1 font-mono text-xs font-semibold text-clay"
                      : "shrink-0 rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-600"
                  }
                >
                  {item.priceLabel}
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.summary}</p>

              <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                {item.highlights.map((h) => (
                  <li key={h} className="flex gap-2">
                    <Sparkles className="mt-0.5 size-3.5 shrink-0 text-clay" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <Button asChild size="sm" className="h-9">
                  <a href={item.primaryAction.href} target="_blank" rel="noreferrer noopener">
                    {item.primaryAction.label}
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
                {item.secondaryAction && (
                  <Button asChild size="sm" variant="outline" className="h-9">
                    <a href={item.secondaryAction.href} target="_blank" rel="noreferrer noopener">
                      {item.secondaryAction.label}
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </SiteLayout>
  );
}
