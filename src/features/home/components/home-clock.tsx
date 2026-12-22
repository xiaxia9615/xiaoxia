import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

const ENTRIES = [
  { to: "/products", label: "商品", desc: "浏览目录" },
  { to: "/skills", label: "技能", desc: "AI 能力介绍" },
  { to: "/assistant", label: "AI 导购", desc: "按预算咨询" },
  { to: "/articles", label: "文章", desc: "记录与笔记" },
] as const;

const STATS = [
  { k: "modules", v: "21", label: "后端模块" },
  { k: "tests", v: "316", label: "自动化测试" },
  { k: "endpoints", v: "123", label: "接口契约" },
];

/** 首页：时钟 + 快捷入口 + 项目指标。 */
export function HomeClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const date = now.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
  });

  return (
    <section className="zhen-root relative overflow-hidden">
      <div className="zhen-paper pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 size-[420px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: "var(--zhen-cinnabar)" }}
      />

      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-16 sm:px-6">
        <p className="font-mono text-sm tracking-widest text-[var(--zhen-ink-dim)]">{date}</p>
        <p className="zhen-seraph mt-4 text-7xl font-black tabular-nums tracking-wider text-[var(--zhen-ink)] sm:text-8xl">
          {hh}:{mm}:{ss}
        </p>

        {/* 快捷入口 */}
        <div className="mt-14 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
          {ENTRIES.map((e) => (
            <Link
              key={e.to}
              to={e.to}
              className="group flex flex-col justify-between border border-[var(--zhen-line)] bg-card p-4 transition-colors hover:border-[var(--zhen-gold)]"
            >
              <div>
                <p className="zhen-seraph text-lg font-bold text-[var(--zhen-ink)]">{e.label}</p>
                <p className="mt-1 text-xs text-[var(--zhen-ink-dim)]">{e.desc}</p>
              </div>
              <ArrowRight className="mt-4 size-4 self-end text-[var(--zhen-ink-dim)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--zhen-gold)]" />
            </Link>
          ))}
        </div>

        {/* 项目指标 */}
        <dl className="mt-12 grid w-full grid-cols-3 gap-6 border-t border-[var(--zhen-line)] pt-6 font-mono">
          {STATS.map((s) => (
            <div key={s.k} className="text-center">
              <dt className="text-[10px] uppercase tracking-widest text-[var(--zhen-ink-dim)]">{s.k}</dt>
              <dd className="mt-1 text-2xl text-[var(--zhen-gold)]">{s.v}</dd>
              <dd className="mt-0.5 text-[11px] text-[var(--zhen-ink-dim)]">{s.label}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-10 font-mono text-xs tracking-widest text-[var(--zhen-ink-dim)]">
          XIAOXIA · LARAVEL 13 + REACT 19 ·{' '}
          <a
            href="https://gitee.com/yang-satan-satan/xiaoxia"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[var(--zhen-gold)]"
          >
            查看源码
          </a>
        </p>
      </div>
    </section>
  );
}
