import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { BaguaCompass } from "./bagua-compass";
import { StreamTerminal } from "./stream-terminal";

/** 主视觉：左文案 + 右数据流终端。 */
export function ZhenHero() {
  return (
    <section className="zhen-root relative overflow-hidden">
      {/* 宣纸底纹 */}
      <div className="zhen-paper pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute -left-40 top-1/3 size-[420px] rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: "var(--zhen-cinnabar)" }}
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-20">
        <div>
          {/* 题签 */}
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-widest text-[var(--zhen-ink-dim)]">
            <span className="h-px w-8 bg-[var(--zhen-cinnabar)]" />
            XIAOXIA · LARAVEL 13 + REACT 19
          </div>

          <h1 className="zhen-seraph mt-6 text-5xl font-black leading-[1.15] tracking-wide text-[var(--zhen-ink)] sm:text-6xl">
            一个全栈
            <br />
            <span className="text-[var(--zhen-cinnabar-bright)]">交易系统</span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-[var(--zhen-ink-dim)]">
            商品、购物车、订单、支付宝回调、复式记账、AI 按次计费。
            模块化单体架构，268 个后端测试 + 48 个前端测试全程守护。
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/products"
              className="group inline-flex items-center gap-2 bg-[var(--zhen-cinnabar)] px-6 py-3 font-mono text-sm text-white transition-colors hover:bg-[var(--zhen-cinnabar-bright)]"
            >
              浏览商品
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="https://github.com/xiaxia9615/xiaoxia"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--zhen-line)] px-6 py-3 font-mono text-sm text-[var(--zhen-ink)] transition-colors hover:border-[var(--zhen-gold)] hover:text-[var(--zhen-gold)]"
            >
              <ExternalLink className="size-4" />
              查看源码
            </a>
          </div>

          {/* 指标 */}
          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-[var(--zhen-line)] pt-6 font-mono">
            {[
              { k: "modules", v: "21", label: "后端模块" },
              { k: "tests", v: "316", label: "自动化测试" },
              { k: "endpoints", v: "123", label: "接口契约" },
            ].map((s) => (
              <div key={s.k}>
                <dt className="text-[10px] uppercase tracking-widest text-[var(--zhen-ink-dim)]">{s.k}</dt>
                <dd className="mt-1 text-2xl text-[var(--zhen-gold)]">{s.v}</dd>
                <dd className="mt-0.5 text-[11px] text-[var(--zhen-ink-dim)]">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <BaguaCompass />
          <div className="mx-auto mt-6 max-w-[420px]">
            <StreamTerminal />
          </div>
        </div>
      </div>
    </section>
  );
}
